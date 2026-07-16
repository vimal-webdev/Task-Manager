const { validationResult } = require('express-validator');
const Task = require('../models/Task');

// @desc    Get all user tasks (with search, filter, sort, pagination)
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const query = { createdBy: userId };

    const { search, category, priority, status, sortBy, order, page = 1, limit = 10 } = req.query;

    // Search filter
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Priority filter
    if (priority) {
      query.priority = priority;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Sorting setup
    let sortOptions = {};
    if (sortBy) {
      const sortOrder = order === 'desc' ? -1 : 1;
      sortOptions[sortBy] = sortOrder;
    } else {
      sortOptions.createdAt = -1; // Default: newest first
    }

    // Pagination setup
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const tasks = await Task.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    const total = await Task.countDocuments(query);

    // Dynamic Overdue check:
    // If a task is not completed, and its deadline has passed, we should ideally mark it or return it as Overdue.
    // For simplicity, we can update it in db if deadline is passed, or compute it. Let's update any overdue task in database on query.
    const now = new Date();
    const updatedTasksPromises = tasks.map(async (task) => {
      if (task.status !== 'Completed' && task.status !== 'Overdue' && task.deadline && new Date(task.deadline) < now) {
        task.status = 'Overdue';
        await task.save();
      }
      return task;
    });

    const updatedTasks = await Promise.all(updatedTasksPromises);

    res.status(200).json({
      success: true,
      count: updatedTasks.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        totalTasks: total
      },
      data: updatedTasks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single task by ID
// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, createdBy: req.user._id });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    // Dynamic Overdue check
    if (task.status !== 'Completed' && task.status !== 'Overdue' && task.deadline && new Date(task.deadline) < new Date()) {
      task.status = 'Overdue';
      await task.save();
    }

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { title, description, priority, deadline, category, aiSuggestion } = req.body;

    const task = await Task.create({
      title,
      description,
      priority,
      deadline,
      category: category || 'General',
      aiSuggestion,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    let task = await Task.findOne({ _id: req.params.id, createdBy: req.user._id });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const { title, description, status, priority, deadline, category, aiSuggestion } = req.body;

    // Check if task is overdue
    let finalStatus = status || task.status;
    if (finalStatus !== 'Completed' && deadline && new Date(deadline) < new Date()) {
      finalStatus = 'Overdue';
    }

    task.title = title || task.title;
    task.description = description !== undefined ? description : task.description;
    task.status = finalStatus;
    task.priority = priority || task.priority;
    task.deadline = deadline !== undefined ? deadline : task.deadline;
    task.category = category || task.category;
    if (aiSuggestion) {
      task.aiSuggestion = aiSuggestion;
    }

    await task.save();

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    res.status(200).json({
      success: true,
      data: {},
      message: 'Task deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask
};
