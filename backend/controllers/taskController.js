const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Task = require('../models/Task');

// In-memory tasks database fallback for offline sandbox mode
const IN_MEMORY_TASKS = [];

// @desc    Get all user tasks (with search, filter, sort, pagination)
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { search, category, priority, status, sortBy, order, page = 1, limit = 10 } = req.query;

    // Check if MongoDB is offline
    if (mongoose.connection.readyState !== 1) {
      console.log('MongoDB is offline. Using in-memory fallback for getTasks.');
      let filtered = IN_MEMORY_TASKS.filter(t => t.createdBy === userId);

      // Search filter
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter(t => 
          (t.title && t.title.toLowerCase().includes(s)) || 
          (t.description && t.description.toLowerCase().includes(s))
        );
      }

      // Category filter
      if (category) {
        filtered = filtered.filter(t => t.category === category);
      }

      // Priority filter
      if (priority) {
        filtered = filtered.filter(t => t.priority === priority);
      }

      // Status filter
      if (status) {
        filtered = filtered.filter(t => t.status === status);
      }

      // Overdue check
      const now = new Date();
      filtered = filtered.map(t => {
        if (t.status !== 'Completed' && t.status !== 'Overdue' && t.deadline && new Date(t.deadline) < now) {
          t.status = 'Overdue';
        }
        return t;
      });

      // Sorting
      if (sortBy) {
        filtered.sort((a, b) => {
          let valA = a[sortBy] || '';
          let valB = b[sortBy] || '';
          if (typeof valA === 'string') {
            return order === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB);
          }
          return order === 'desc' ? valB - valA : valA - valB;
        });
      } else {
        // Default: newest first
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }

      // Pagination
      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const skip = (pageNum - 1) * limitNum;
      const paginated = filtered.slice(skip, skip + limitNum);

      return res.status(200).json({
        success: true,
        count: paginated.length,
        pagination: {
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(filtered.length / limitNum),
          totalTasks: filtered.length
        },
        data: paginated
      });
    }

    const query = { createdBy: userId };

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
    // Check if MongoDB is offline
    if (mongoose.connection.readyState !== 1) {
      const task = IN_MEMORY_TASKS.find(t => t._id === req.params.id && t.createdBy === req.user._id);
      if (!task) {
        return res.status(404).json({ success: false, message: 'Task not found' });
      }
      if (task.status !== 'Completed' && task.status !== 'Overdue' && task.deadline && new Date(task.deadline) < new Date()) {
        task.status = 'Overdue';
      }
      return res.status(200).json({
        success: true,
        data: task
      });
    }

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

    // Check if MongoDB is offline
    if (mongoose.connection.readyState !== 1) {
      console.log('MongoDB is offline. Creating task in-memory.');
      const task = {
        _id: 'mock_task_' + Date.now(),
        title,
        description,
        priority,
        deadline,
        category: category || 'General',
        aiSuggestion,
        status: 'Pending',
        createdBy: req.user._id,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      IN_MEMORY_TASKS.push(task);
      return res.status(201).json({
        success: true,
        data: task
      });
    }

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

    // Check if MongoDB is offline
    if (mongoose.connection.readyState !== 1) {
      console.log('MongoDB is offline. Updating task in-memory.');
      const taskIndex = IN_MEMORY_TASKS.findIndex(t => t._id === req.params.id && t.createdBy === req.user._id);
      if (taskIndex === -1) {
        return res.status(404).json({ success: false, message: 'Task not found' });
      }
      const task = IN_MEMORY_TASKS[taskIndex];
      const { title, description, status, priority, deadline, category, aiSuggestion } = req.body;
      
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
      task.updatedAt = new Date();

      IN_MEMORY_TASKS[taskIndex] = task;

      return res.status(200).json({
        success: true,
        data: task
      });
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
    // Check if MongoDB is offline
    if (mongoose.connection.readyState !== 1) {
      console.log('MongoDB is offline. Deleting task in-memory.');
      const taskIndex = IN_MEMORY_TASKS.findIndex(t => t._id === req.params.id && t.createdBy === req.user._id);
      if (taskIndex === -1) {
        return res.status(404).json({ success: false, message: 'Task not found' });
      }
      IN_MEMORY_TASKS.splice(taskIndex, 1);
      return res.status(200).json({
        success: true,
        data: {},
        message: 'Task deleted successfully'
      });
    }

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
