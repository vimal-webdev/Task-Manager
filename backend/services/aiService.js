const { model, isAIConfigured } = require('../config/gemini');

/**
 * Fallback Mock AI suggest logic if Gemini API is not configured or fails
 */
const generateMockSuggestions = (title, description = '') => {
  const content = (title + ' ' + description).toLowerCase();
  
  let priority = 'Medium';
  let suggestion = 'Plan your tasks ahead. Set a specific block of focus time in your calendar for this.';
  let subtasks = [];

  // Determine priority
  if (
    content.includes('urgent') ||
    content.includes('asap') ||
    content.includes('tomorrow') ||
    content.includes('today') ||
    content.includes('exam') ||
    content.includes('deadline') ||
    content.includes('boss') ||
    content.includes('submit') ||
    content.includes('presentation')
  ) {
    priority = 'High';
  } else if (
    content.includes('learn') ||
    content.includes('read') ||
    content.includes('watch') ||
    content.includes('check') ||
    content.includes('maybe') ||
    content.includes('clean') ||
    content.includes('buy') ||
    content.includes('shop')
  ) {
    priority = 'Low';
  }

  // Determine suggestions and subtasks based on keywords
  if (content.includes('project') || content.includes('assignment') || content.includes('build') || content.includes('develop')) {
    suggestion = 'Breaking down full development/assignment cycles keeps you on track. Focus on core requirements first, then refine.';
    subtasks = [
      'Define clear requirements and project scope',
      'Set up basic project workspace and repository',
      'Implement core features / outline main sections',
      'Test functionality / verify work against criteria',
      'Refactor code / proofread and submit'
    ];
  } else if (content.includes('clean') || content.includes('house') || content.includes('room') || content.includes('laundry')) {
    suggestion = 'Tackle rooms one by one. Set a 20-minute timer to clean efficiently without burning out.';
    subtasks = [
      'Gather necessary cleaning supplies',
      'Declutter surfaces and put away misplaced items',
      'Dust, wipe surfaces, and clean high-touch areas',
      'Sweep, vacuum, or mop the floors',
      'Empty the trash bins'
    ];
  } else if (content.includes('study') || content.includes('exam') || content.includes('learn') || content.includes('course') || content.includes('read')) {
    suggestion = 'Use the Pomodoro technique (25 min study, 5 min break). Active recall is much more effective than passive reading.';
    subtasks = [
      'Identify key concepts or chapters to focus on',
      'Gather materials (notes, books, reference sheets)',
      'Review concepts and practice with self-testing or exercises',
      'Summarize main ideas in your own words',
      'Take a short quiz or explain the topic to a peer'
    ];
  } else if (content.includes('buy') || content.includes('shop') || content.includes('get') || content.includes('groceries')) {
    suggestion = 'Avoid shopping while hungry or distracted. Create a strict list to prevent impulse purchases.';
    subtasks = [
      'Draft a list of needed items',
      'Check current stock at home to avoid duplicates',
      'Compare store locations or online options',
      'Purchase items and keep the receipt/invoice',
      'Store items in their designated places'
    ];
  } else {
    suggestion = `Break down "${title}" into manageable milestones. Focus on completing the first subtask to build momentum.`;
    subtasks = [
      `Create a detailed list of materials or steps needed for "${title}"`,
      'Schedule a dedicated 45-minute block to start working',
      'Execute the main workload step-by-step',
      'Perform a final quality check on your completed task'
    ];
  }

  return { priority, suggestion, subtasks };
};

/**
 * Generate task priority and improvement suggestions using Google Gemini API
 */
const generateTaskSuggestions = async (title, description = '') => {
  if (!isAIConfigured()) {
    console.log('Gemini API not configured. Serving mock suggestions.');
    return generateMockSuggestions(title, description);
  }

  try {
    const prompt = `You are an expert productivity assistant.
Analyze this task to provide prioritization and subtasks:
Task Title: "${title}"
Task Description: "${description || 'No description provided'}"

Provide a JSON response containing exactly:
1. "priority": High, Medium, or Low (choose the most suitable one).
2. "suggestion": A concise, actionable advice or tip (1-2 sentences) to complete this task successfully.
3. "subtasks": An array of 3-5 clear, bite-sized logical steps to break down the main task.

Return ONLY the raw JSON object string. Do not wrap it in markdown tags (like \`\`\`json ... \`\`\`), do not output HTML, do not write additional text, just output valid JSON that can be parsed with JSON.parse.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let text = response.text().trim();

    // Clean up response text if the model wrapped it in markdown code blocks
    if (text.startsWith('```')) {
      text = text.replace(/^```(json)?/, '').replace(/```$/, '').trim();
    }

    try {
      const parsed = JSON.parse(text);
      if (parsed.priority && parsed.suggestion && Array.isArray(parsed.subtasks)) {
        return {
          priority: parsed.priority,
          suggestion: parsed.suggestion,
          subtasks: parsed.subtasks
        };
      }
    } catch (parseErr) {
      console.warn('Failed to parse Gemini response as JSON. Raw response:', text);
    }

    // Fallback if parsing fails but API returned text
    return generateMockSuggestions(title, description);

  } catch (error) {
    console.error('Gemini API call failed:', error.message);
    return generateMockSuggestions(title, description);
  }
};

module.exports = {
  generateTaskSuggestions,
  generateMockSuggestions
};
