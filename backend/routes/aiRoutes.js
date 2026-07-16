const express = require('express');
const { check } = require('express-validator');
const { getSuggestions } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Apply auth protection middleware to all AI routes
router.use(protect);

router.post(
  '/suggest',
  [
    check('title', 'Title is required to generate AI suggestion').not().isEmpty().trim()
  ],
  getSuggestions
);

module.exports = router;
