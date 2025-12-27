const Task = require('../models/Task');
const { sendEmail } = require('../utils/emailService');

// In-memory caches to avoid duplicate sends within the same process/day.
// These reset on process restart, which is acceptable given the constraint
// of not altering the database schema.
const loginReminderCache = new Set(); // key: `${userId}:${dateString}`
let lastCronRunDate = null; // YYYY-MM-DD string to avoid duplicate daily cron sends
let lastTomorrowReminderDate = null; // YYYY-MM-DD string to avoid duplicate tomorrow reminder cron sends
const tomorrowReminderSentUsers = new Set(); // key: `${userId}:${dateString}` to track per-user sends per day

// Helper to get start/end of a day in UTC for consistent MongoDB queries
// MongoDB stores dates in UTC, so we need to query in UTC to match correctly
// This function calculates the date range for a calendar day
// The key issue: tasks stored with dueDate need to match the calendar day, not exact UTC times
const getDayRange = (offsetDays = 0) => {
  const now = new Date();
  
  // Get today's date components in local time
  const localYear = now.getFullYear();
  const localMonth = now.getMonth();
  const localDay = now.getDate();
  
  // Calculate target day
  const targetDate = new Date(localYear, localMonth, localDay + offsetDays);
  
  // Get the date string in YYYY-MM-DD format for the target day
  // This ensures we're working with the calendar day, not a timezone-converted date
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth(); // 0-11
  const day = targetDate.getDate();
  
  // Create UTC dates for midnight of the target day
  // Date.UTC interprets these as UTC values, creating dates at midnight UTC
  // But we need to account for the fact that tasks might be stored with different UTC times
  // representing the same calendar day in different timezones
  
  // Create start: beginning of target day in UTC
  // Since tasks can be stored with times anywhere from 00:00 UTC to 23:59 UTC for the same calendar day
  // we need a range that covers the entire calendar day
  // The safest approach: use a 24-hour range starting from midnight UTC of the target calendar day
  const startUTC = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
  
  // Create end: beginning of next day in UTC (exclusive)
  const endUTC = new Date(Date.UTC(year, month, day + 1, 0, 0, 0, 0));

  return { start: startUTC, end: endUTC };
};

const buildTaskLines = (tasks) =>
  tasks
    .map((t) => `- ${t.title} (Due: ${new Date(t.dueDate).toDateString()})`)
    .join('\n');

// Send daily notifications for tasks due today (excluding completed)
const sendTodayDueNotifications = async () => {
  const todayKey = new Date().toISOString().slice(0, 10);
  if (lastCronRunDate === todayKey) {
    return; // already processed today
  }

  const { start, end } = getDayRange(0);
  const tasks = await Task.find({
    completed: false,
    dueDate: { $gte: start, $lt: end },
  }).populate('user', 'email username');

  if (!tasks.length) {
    lastCronRunDate = todayKey;
    return;
  }

  // Group by user
  const tasksByUser = tasks.reduce((acc, task) => {
    const key = task.user?._id?.toString();
    if (!key || !task.user.email) return acc;
    acc[key] = acc[key] || { user: task.user, tasks: [] };
    acc[key].tasks.push(task);
    return acc;
  }, {});

  for (const { user, tasks: userTasks } of Object.values(tasksByUser)) {
    const text = [
      `Hi ${user.username || 'there'},`,
      '',
      'You have tasks due today:',
      buildTaskLines(userTasks),
      '',
      'Please take action before they become overdue.',
    ].join('\n');

    try {
      await sendEmail({
        to: user.email,
        subject: 'Tasks due today',
        text,
      });
    } catch (err) {
      console.error('Failed to send today-due email:', err.message);
    }
  }

  lastCronRunDate = todayKey;
};

// Send a reminder on login for tasks due tomorrow (single email per user per day)
const sendTomorrowReminderOnLogin = async (userId) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const cacheKey = `${userId}:${todayKey}`;

  if (loginReminderCache.has(cacheKey)) {
    return; // already sent today for this user
  }

  const { start, end } = getDayRange(1); // tomorrow
  const tasks = await Task.find({
    user: userId,
    completed: false,
    dueDate: { $gte: start, $lt: end },
  });

  if (!tasks.length) {
    return;
  }

  const userTasks = tasks;

  // Fetch user email via population
  // (No schema change; we query one of the tasks to populate user)
  const taskWithUser = await Task.findOne({ _id: userTasks[0]._id }).populate('user', 'email username');
  const user = taskWithUser?.user;
  if (!user || !user.email) {
    return;
  }

  const text = [
    `Hi ${user.username || 'there'},`,
    '',
    'Reminder: you have tasks due tomorrow:',
    buildTaskLines(userTasks),
    '',
    'Stay ahead and plan your work!',
  ].join('\n');

  try {
    await sendEmail({
      to: user.email,
      subject: 'Reminder: tasks due tomorrow',
      text,
    });
    loginReminderCache.add(cacheKey);
  } catch (err) {
    console.error('Failed to send tomorrow reminder:', err.message);
  }
};

// Send automated reminder emails for tasks due tomorrow (D-1 day reminder)
// This function is called by a cron job at 9:00 AM server local time
// It sends one consolidated email per user listing all their tasks due the next day
// Only incomplete tasks are included, and each user receives at most one email per day
const sendTomorrowDueReminders = async () => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const tomorrowKey = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  
  console.log(`[Tomorrow Reminder] Cron job executed at ${new Date().toISOString()}`);
  console.log(`[Tomorrow Reminder] Today: ${todayKey}, Checking for tasks due tomorrow: ${tomorrowKey}`);
  
  // In-memory safeguard: prevent duplicate sends on the same day
  // This ensures the reminder is sent only once per day, even if cron fires multiple times
  if (lastTomorrowReminderDate === todayKey) {
    console.log(`[Tomorrow Reminder] Already processed today (${todayKey}), skipping`);
    return; // already processed today
  }

  // Clear user cache when starting a new day (only entries from previous days remain in cache)
  // Since cache keys include the date, old entries won't match, but we clear for cleanliness
  if (lastTomorrowReminderDate !== null && lastTomorrowReminderDate !== todayKey) {
    tomorrowReminderSentUsers.clear();
  }

  // Calculate tomorrow's date range (start and end of tomorrow in UTC)
  // This represents D, the actual due date. We're sending reminders on D-1
  const { start, end } = getDayRange(1); // tomorrow = offsetDays = 1

  console.log(`[Tomorrow Reminder] Querying tasks with dueDate between ${start.toISOString()} and ${end.toISOString()}`);

  // Query all incomplete tasks due tomorrow
  // Only include tasks where completed is false
  const tasks = await Task.find({
    completed: false,
    dueDate: { $gte: start, $lt: end },
  }).populate('user', 'email username');

  console.log(`[Tomorrow Reminder] Found ${tasks.length} incomplete task(s) due tomorrow`);

  // If no tasks found, mark as processed and return early
  if (!tasks.length) {
    console.log(`[Tomorrow Reminder] No tasks found, marking ${todayKey} as processed`);
    lastTomorrowReminderDate = todayKey;
    return;
  }

  // Group tasks by user to send consolidated emails
  // Each user will receive a single email with all their tasks due tomorrow
  const tasksByUser = tasks.reduce((acc, task) => {
    const key = task.user?._id?.toString();
    if (!key || !task.user.email) return acc; // Skip if user info is missing
    acc[key] = acc[key] || { user: task.user, tasks: [] };
    acc[key].tasks.push(task);
    return acc;
  }, {});

  // Send one consolidated email per user
  for (const { user, tasks: userTasks } of Object.values(tasksByUser)) {
    const userCacheKey = `${user._id.toString()}:${todayKey}`;
    
    // Additional safeguard: ensure we don't send duplicate emails to the same user on the same day
    if (tomorrowReminderSentUsers.has(userCacheKey)) {
      continue; // already sent to this user today
    }

    // Build email content with all tasks due tomorrow
    const text = [
      `Hi ${user.username || 'there'},`,
      '',
      'Reminder: you have tasks due tomorrow:',
      buildTaskLines(userTasks),
      '',
      'Please plan ahead to complete them on time.',
    ].join('\n');

    try {
      // Use existing email utility to send the reminder
      console.log(`[Tomorrow Reminder] Sending email to ${user.email} with ${userTasks.length} task(s)`);
      await sendEmail({
        to: user.email,
        subject: 'Reminder: tasks due tomorrow',
        text,
      });
      
      console.log(`[Tomorrow Reminder] Successfully sent email to ${user.email}`);
      // Mark this user as sent for today
      tomorrowReminderSentUsers.add(userCacheKey);
    } catch (err) {
      console.error(`[Tomorrow Reminder] Failed to send email to ${user.email}:`, err.message);
      console.error(err);
    }
  }

  // Mark today as processed
  // The user cache will be cleared at the start of the next day's run
  lastTomorrowReminderDate = todayKey;
  console.log(`[Tomorrow Reminder] Completed processing for ${todayKey}`);
};

module.exports = {
  sendTodayDueNotifications,
  sendTomorrowReminderOnLogin,
  sendTomorrowDueReminders,
};

