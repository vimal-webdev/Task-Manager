const { generateTaskSuggestions } = require('../services/aiService');

// @desc    Generate task priority and improvement suggestions using Gemini
// @route   POST /api/ai/suggest
// @access  Private
const getSuggestions = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Please provide a task title' });
    }

    const suggestions = await generateTaskSuggestions(title, description);

    res.status(200).json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuggestions
};
