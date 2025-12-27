const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  dueDate: {
    type: Date,
    required: true
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    default: 'medium'
  },
  completed: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Calculate priority based on the number of days between "today" and the due date
// - High:    due in <= 5 days (including overdue / today)
// - Medium:  due in > 5 and <= 10 days
// - Low:     due in > 10 days
const calculatePriority = (dueDate) => {
  if (!dueDate) return 'low';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  
  const diffTime = due - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 5) return 'high';
  if (diffDays <= 10) return 'medium';
  return 'low';
};

// Expose calculator so controllers can use it without duplicating logic
taskSchema.statics.calculatePriority = calculatePriority;

// Create index for better query performance
taskSchema.index({ user: 1, completed: 1, dueDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
