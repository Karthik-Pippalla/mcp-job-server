/**
 * Firebase Functions Entry Point
 * Wraps the Express app for Firebase Cloud Functions
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');

// Initialize Firebase Admin (optional, for Firebase services)
try {
  admin.initializeApp();
} catch (error) {
  // Already initialized, ignore
  console.log('[Firebase] Admin already initialized');
}

// Import the Express app
const app = require('./src/index');

// Export as Firebase HTTP Function
// This will be available at: https://REGION-PROJECT_ID.cloudfunctions.net/api
exports.api = functions
  .region('us-central1') // Change to your preferred region
  .https
  .onRequest(app);

// Optional: Export health check as separate function
exports.health = functions
  .region('us-central1')
  .https
  .onRequest((req, res) => {
    res.json({ 
      status: 'ok', 
      service: 'mcp-job-server', 
      version: '0.1.0',
      platform: 'firebase-functions'
    });
  });


