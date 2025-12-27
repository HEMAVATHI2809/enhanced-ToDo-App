const cron = require('node-cron');
const { sendTodayDueNotifications, sendTomorrowDueReminders } = require('./notificationService');


const scheduleDailyNotifications = () => {
  cron.schedule('0 8 * * *', () => {
    sendTodayDueNotifications().catch((err) =>
      console.error('Cron job failed:', err.message)
    );
  });
};

const scheduleTomorrowReminders = () => {
  console.log('[Scheduler] Registering tomorrow reminder cron job (9:00 AM daily)');
  cron.schedule('0 9 * * *', () => {
    console.log('[Scheduler] Tomorrow reminder cron job triggered');
    sendTomorrowDueReminders().catch((err) => {
      console.error('[Scheduler] Tomorrow reminder cron job failed:', err.message);
      console.error(err);
    });
  });
  console.log('[Scheduler] Tomorrow reminder cron job registered successfully');
};

module.exports = {
  scheduleDailyNotifications,
  scheduleTomorrowReminders,
};

