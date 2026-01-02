/*
 * OpenAI Configuration
 * Role: Initialize and configure OpenAI client with API key from environment
 */

const OpenAI = require('openai');

// Validate API key is present
if (!process.env.OPENAI_API_KEY) {
  console.warn('[OpenAI Config] WARNING: OPENAI_API_KEY not set. OpenAI features will be disabled.');
}

// Initialize OpenAI client (will be null if API key is missing)
let openaiClient = null;

try {
  if (process.env.OPENAI_API_KEY) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log('[OpenAI Config] OpenAI client initialized successfully');
  }
} catch (error) {
  console.error('[OpenAI Config] Failed to initialize OpenAI client:', error.message);
  openaiClient = null;
}

/**
 * Get the OpenAI client instance
 * @returns {OpenAI|null} OpenAI client or null if not configured
 */
function getOpenAIClient() {
  return openaiClient;
}

/**
 * Check if OpenAI is available
 * @returns {boolean} True if OpenAI client is initialized
 */
function isOpenAIAvailable() {
  return openaiClient !== null;
}

module.exports = {
  getOpenAIClient,
  isOpenAIAvailable,
};

