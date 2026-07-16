const { GoogleGenerativeAI } = require('@google/generative-ai');

let model = null;

if (process.env.GEMINI_API_KEY) {
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    console.log('Gemini AI Client initialized successfully.');
  } catch (error) {
    console.error('Failed to initialize Gemini AI client:', error.message);
  }
} else {
  console.warn('GEMINI_API_KEY is not defined in environment variables. Falling back to Mock AI suggestions.');
}

module.exports = {
  model,
  isAIConfigured: () => !!model
};
