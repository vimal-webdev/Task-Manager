const express = require('express');
const { check } = require('express-validator');
const { getTasks, getTask, createTask, updateTask, deleteTask } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Apply auth protection middleware to all task routes
router.use(protect);

router.route('/')
  .get(getTasks)
  .post(
    [
      check('title', 'Title is required').not().isEmpty().trim()
    ],
    createTask
  );

router.route('/:id')
  .get(getTask)
  .put(
    [
      check('title', 'Title cannot be empty').optional().not().isEmpty().trim()
    ],
    updateTask
  )
  .delete(deleteTask);

module.exports = router;
