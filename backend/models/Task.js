const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a task title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Completed', 'Overdue'],
    default: 'Pending'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  deadline: {
    type: Date
  },
  category: {
    type: String,
    default: 'General',
    trim: true
  },
  aiSuggestion: {
    priority: {
      type: String
    },
    suggestion: {
      type: String
    },
    subtasks: [{
      type: String
    }],
    generatedAt: {
      type: Date
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to speed up filtering tasks by user
taskSchema.index({ createdBy: 1, status: 1, priority: 1 });

module.exports = mongoose.model('Task', taskSchema);
