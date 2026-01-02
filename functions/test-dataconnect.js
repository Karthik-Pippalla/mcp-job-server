#!/usr/bin/env node

/**
 * Firebase Data Connect Integration Test Script
 * 
 * This script tests the Firebase Data Connect integration by:
 * 1. Initializing Firebase Admin (Data Connect functions create their own instance)
 * 2. Testing all CRUD operations on all entities
 * 3. Verifying queries and mutations work correctly
 * 4. Reporting test results with detailed error messages
 * 
 * Usage:
 *   node test-dataconnect.js
 *   or
 *   npm run test:dataconnect
 * 
 * Environment Variables:
 *   - GOOGLE_APPLICATION_CREDENTIALS (optional, for local testing)
 *   - Or use Firebase Functions config when deployed
 */

const admin = require('firebase-admin');
const { randomUUID } = require('crypto');
const {
  createUser,
  getUserWithProfile,
  upsertProfile,
  createResume,
  getResumesByProfile,
  createApplication,
  getUserApplications,
  createApplicationPlan,
  createEvent,
  getApplicationEvents
} = require('./src/dataconnect-admin-generated');

// Helper function to generate UUID
function generateUUID() {
  return randomUUID();
}

// Helper function to get current timestamp in ISO format
function getCurrentTimestamp() {
  return new Date().toISOString();
}

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✓ ${message}`, 'green');
}

function logError(message) {
  log(`✗ ${message}`, 'red');
}

function logInfo(message) {
  log(`ℹ ${message}`, 'blue');
}

function logTest(message) {
  log(`\n▶ ${message}`, 'cyan');
}

// Test results tracking
const testResults = {
  passed: 0,
  failed: 0,
  errors: []
};

// Test data storage (for cleanup)
const testData = {
  userId: null,
  profileId: null,
  resumeId: null,
  applicationId: null,
  applicationPlanId: null,
  eventIds: []
};

/**
 * Initialize Firebase Admin
 * Note: Data Connect functions will create their own DataConnect instance internally
 */
async function initializeFirebaseAdmin() {
  logTest('Initializing Firebase Admin...');
  
  try {
    // Check for service account key file in current directory
    const fs = require('fs');
    const path = require('path');
    
    let serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    
    // Check if env var is set to a placeholder value or invalid path
    if (serviceAccountPath) {
      if (serviceAccountPath.includes('/path/to/') || 
          serviceAccountPath === '' || 
          !fs.existsSync(serviceAccountPath)) {
        if (serviceAccountPath.includes('/path/to/')) {
          logInfo('Ignoring placeholder value in GOOGLE_APPLICATION_CREDENTIALS');
        } else if (!fs.existsSync(serviceAccountPath)) {
          logInfo(`GOOGLE_APPLICATION_CREDENTIALS points to non-existent file: ${serviceAccountPath}`);
        }
        serviceAccountPath = null;
      }
    }
    
    // If no env var set or it's invalid, try to find service account file in current directory
    if (!serviceAccountPath) {
      try {
        const files = fs.readdirSync(__dirname);
        const serviceAccountFiles = files.filter(file => 
          file.endsWith('.json') && 
          (file.includes('firebase-adminsdk') || file.includes('service-account'))
        );
        
        if (serviceAccountFiles.length > 0) {
          serviceAccountPath = path.join(__dirname, serviceAccountFiles[0]);
          logInfo(`Found service account key: ${serviceAccountFiles[0]}`);
        }
      } catch (err) {
        // Directory read failed, continue without auto-detection
        logInfo('Could not read directory for service account files');
      }
    }
    
    // Initialize Firebase Admin if not already initialized
    if (!admin.apps.length) {
      let initOptions = {};
      
      // If we have a service account key file, use it
      if (serviceAccountPath) {
        // Check if file exists
        if (!fs.existsSync(serviceAccountPath)) {
          logError(`Service account file not found: ${serviceAccountPath}`);
          logInfo('Falling back to default credentials...');
          serviceAccountPath = null; // Clear it so we try default credentials
        } else {
          try {
            const serviceAccount = require(serviceAccountPath);
            
            // Validate it's a service account key
            if (!serviceAccount.type || serviceAccount.type !== 'service_account') {
              logError(`File ${serviceAccountPath} does not appear to be a valid service account key`);
              logInfo('Falling back to default credentials...');
              serviceAccountPath = null; // Clear it so we try default credentials
            } else {
              initOptions = {
                credential: admin.credential.cert(serviceAccount)
              };
              logInfo(`Using service account: ${serviceAccount.client_email}`);
            }
          } catch (err) {
            logError(`Failed to load service account from ${serviceAccountPath}: ${err.message}`);
            logInfo('Falling back to default credentials...');
            serviceAccountPath = null; // Clear it so we try default credentials
          }
        }
      }
      
      // Try to initialize
      try {
        admin.initializeApp(initOptions);
        logSuccess('Firebase Admin initialized');
      } catch (err) {
        // If initialization fails, provide helpful error message
        logError('Firebase Admin initialization failed');
        logError(`Error: ${err.message}`);
        logInfo('\nTo fix this, choose one of the following options:');
        logInfo('Option 1: Set GOOGLE_APPLICATION_CREDENTIALS environment variable');
        logInfo('  export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account-key.json"');
        logInfo('\nOption 2: Place service account key file in functions/ directory');
        logInfo('  The script will automatically detect files matching: *firebase-adminsdk*.json');
        logInfo('\nOption 3: Use gcloud authentication');
        logInfo('  gcloud auth application-default login');
        logInfo('\nOption 4: If running in Firebase Functions, credentials are automatic');
        throw new Error('Firebase Admin initialization failed. See instructions above.');
      }
    } else {
      logSuccess('Firebase Admin already initialized');
    }

    logSuccess('Data Connect functions ready (will use default instance)');
  } catch (error) {
    logError(`Failed to initialize Firebase Admin: ${error.message}`);
    throw error;
  }
}

/**
 * Test 1: Create User
 */
async function testCreateUser() {
  logTest('Test 1: Creating a test user...');
  
  try {
    const testEmail = `test-${Date.now()}@test.local`;
    const now = getCurrentTimestamp();
    const result = await createUser({
      id: generateUUID(),
      email: testEmail,
      passwordHash: null,
      createdAt: now,
      updatedAt: now
    });

    if (result.data?.user_insert?.id) {
      testData.userId = result.data.user_insert.id;
      logSuccess(`User created with ID: ${testData.userId}`);
      testResults.passed++;
      return true;
    } else {
      // Check for errors in the result
      if (result.errors && result.errors.length > 0) {
        throw new Error(result.errors.map(e => e.message).join('; '));
      }
      throw new Error('User creation did not return an ID. Response: ' + JSON.stringify(result));
    }
  } catch (error) {
    logError(`Failed to create user: ${error.message}`);
    
    // Provide helpful hints for common errors
    if (error.message.includes('credentials') || error.message.includes('OAuth2')) {
      logInfo('Hint: Make sure you have set up Firebase Admin credentials');
      logInfo('See the initialization error above for setup instructions');
    } else if (error.message.includes('permission') || error.message.includes('denied')) {
      logInfo('Hint: Check that your service account has Data Connect permissions');
    } else if (error.message.includes('was not found') || error.message.includes('connector')) {
      logInfo('Hint: The Data Connect connector needs to be deployed');
      logInfo('Run: firebase dataconnect:sdk:generate');
      logInfo('Then: firebase deploy --only dataconnect');
      logInfo('Or deploy from the dataconnect/ directory');
    }
    
    testResults.failed++;
    testResults.errors.push({ test: 'CreateUser', error: error.message });
    return false;
  }
}

/**
 * Test 2: Get User with Profile
 */
async function testGetUserWithProfile() {
  logTest('Test 2: Getting user with profile...');
  
  if (!testData.userId) {
    logError('Cannot test - no user ID available');
    testResults.failed++;
    return false;
  }

  try {
    const result = await getUserWithProfile({
      userId: testData.userId
    });

    if (result.data?.user) {
      logSuccess(`Retrieved user: ${result.data.user.email}`);
      if (result.data.user.profile) {
        logInfo(`User has profile: ${result.data.user.profile.id}`);
        testData.profileId = result.data.user.profile.id;
      }
      testResults.passed++;
      return true;
    } else {
      throw new Error('User query did not return user data');
    }
  } catch (error) {
    logError(`Failed to get user: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'GetUserWithProfile', error: error.message });
    return false;
  }
}

/**
 * Test 3: Upsert Profile
 */
async function testUpsertProfile() {
  logTest('Test 3: Creating/updating profile...');
  
  if (!testData.userId) {
    logError('Cannot test - no user ID available');
    testResults.failed++;
    return false;
  }

  try {
    const profileData = JSON.stringify({
      firstName: 'Test',
      lastName: 'User',
      phone: '555-1234',
      address: '123 Test St'
    });

    const now = getCurrentTimestamp();
    const result = await upsertProfile({
      id: generateUUID(),
      userId: testData.userId,
      profileData: profileData,
      status: 'active',
      createdAt: now,
      updatedAt: now
    });

    if (result.data?.profile_insert?.id) {
      testData.profileId = result.data.profile_insert.id;
      logSuccess(`Profile created/updated with ID: ${testData.profileId}`);
      testResults.passed++;
      return true;
    } else {
      throw new Error('Profile upsert did not return an ID');
    }
  } catch (error) {
    logError(`Failed to upsert profile: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'UpsertProfile', error: error.message });
    return false;
  }
}

/**
 * Test 4: Create Resume
 */
async function testCreateResume() {
  logTest('Test 4: Creating a resume...');
  
  if (!testData.profileId) {
    logError('Cannot test - no profile ID available');
    testResults.failed++;
    return false;
  }

  try {
    const resumeData = JSON.stringify({
      skills: ['JavaScript', 'Node.js', 'PostgreSQL'],
      experience: '5 years',
      education: 'BS Computer Science'
    });

    const now = getCurrentTimestamp();
    const result = await createResume({
      id: generateUUID(),
      profileId: testData.profileId,
      fileName: 'test-resume.pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
      storageKey: 'resumes/test-resume.pdf',
      resumeData: resumeData,
      createdAt: now
    });

    if (result.data?.resume_insert?.id) {
      testData.resumeId = result.data.resume_insert.id;
      logSuccess(`Resume created with ID: ${testData.resumeId}`);
      testResults.passed++;
      return true;
    } else {
      throw new Error('Resume creation did not return an ID');
    }
  } catch (error) {
    logError(`Failed to create resume: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'CreateResume', error: error.message });
    return false;
  }
}

/**
 * Test 5: Get Resumes by Profile
 */
async function testGetResumesByProfile() {
  logTest('Test 5: Getting resumes by profile...');
  
  if (!testData.profileId) {
    logError('Cannot test - no profile ID available');
    testResults.failed++;
    return false;
  }

  try {
    const result = await getResumesByProfile({
      profileId: testData.profileId
    });

    if (result.data?.resumes) {
      logSuccess(`Retrieved ${result.data.resumes.length} resume(s)`);
      if (result.data.resumes.length > 0) {
        logInfo(`First resume: ${result.data.resumes[0].fileName}`);
      }
      testResults.passed++;
      return true;
    } else {
      throw new Error('Resume query did not return data');
    }
  } catch (error) {
    logError(`Failed to get resumes: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'GetResumesByProfile', error: error.message });
    return false;
  }
}

/**
 * Test 6: Create Application
 */
async function testCreateApplication() {
  logTest('Test 6: Creating an application...');
  
  if (!testData.userId) {
    logError('Cannot test - no user ID available');
    testResults.failed++;
    return false;
  }

  try {
    const now = getCurrentTimestamp();
    const result = await createApplication({
      id: generateUUID(),
      userId: testData.userId,
      pageUrl: 'https://example.com/jobs/123',
      pageTitle: 'Software Engineer - Example Corp',
      status: 'pending',
      createdAt: now,
      updatedAt: now
    });

    if (result.data?.application_insert?.id) {
      testData.applicationId = result.data.application_insert.id;
      logSuccess(`Application created with ID: ${testData.applicationId}`);
      testResults.passed++;
      return true;
    } else {
      throw new Error('Application creation did not return an ID');
    }
  } catch (error) {
    logError(`Failed to create application: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'CreateApplication', error: error.message });
    return false;
  }
}

/**
 * Test 7: Get User Applications
 */
async function testGetUserApplications() {
  logTest('Test 7: Getting user applications...');
  
  if (!testData.userId) {
    logError('Cannot test - no user ID available');
    testResults.failed++;
    return false;
  }

  try {
    const result = await getUserApplications({
      userId: testData.userId
    });

    if (result.data?.applications) {
      logSuccess(`Retrieved ${result.data.applications.length} application(s)`);
      if (result.data.applications.length > 0) {
        logInfo(`First application: ${result.data.applications[0].pageTitle}`);
      }
      testResults.passed++;
      return true;
    } else {
      throw new Error('Application query did not return data');
    }
  } catch (error) {
    logError(`Failed to get applications: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'GetUserApplications', error: error.message });
    return false;
  }
}

/**
 * Test 8: Create Application Plan
 */
async function testCreateApplicationPlan() {
  logTest('Test 8: Creating an application plan...');
  
  if (!testData.applicationId) {
    logError('Cannot test - no application ID available');
    testResults.failed++;
    return false;
  }

  try {
    const planData = JSON.stringify({
      fields: [
        { name: 'firstName', value: 'Test', confidence: 0.95 },
        { name: 'lastName', value: 'User', confidence: 0.95 },
        { name: 'email', value: 'test@example.com', confidence: 0.90 }
      ],
      strategy: 'autofill'
    });

    const now = getCurrentTimestamp();
    const result = await createApplicationPlan({
      id: generateUUID(),
      applicationId: testData.applicationId,
      planData: planData,
      createdAt: now,
      updatedAt: now
    });

    if (result.data?.applicationPlan_insert?.id) {
      testData.applicationPlanId = result.data.applicationPlan_insert.id;
      logSuccess(`Application plan created with ID: ${testData.applicationPlanId}`);
      testResults.passed++;
      return true;
    } else {
      throw new Error('Application plan creation did not return an ID');
    }
  } catch (error) {
    logError(`Failed to create application plan: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'CreateApplicationPlan', error: error.message });
    return false;
  }
}

/**
 * Test 9: Create Event
 */
async function testCreateEvent() {
  logTest('Test 9: Creating an event...');
  
  if (!testData.userId || !testData.applicationId) {
    logError('Cannot test - missing user or application ID');
    testResults.failed++;
    return false;
  }

  try {
    const eventPayload = JSON.stringify({
      action: 'form_detected',
      fields: ['firstName', 'lastName', 'email']
    });

    const now = getCurrentTimestamp();
    // Use seconds instead of milliseconds for GraphQL Int type (32-bit limit)
    // GraphQL Int can only hold values up to ~2.1 billion, but Date.now() returns milliseconds
    // which exceeds this. We'll use seconds (divide by 1000) or use a smaller value
    const timestampSeconds = Math.floor(Date.now() / 1000);
    const result = await createEvent({
      id: generateUUID(),
      userId: testData.userId,
      applicationId: testData.applicationId,
      eventType: 'form_detected',
      timestamp: timestampSeconds,
      payload: eventPayload,
      createdAt: now
    });

    if (result.data?.event_insert?.id) {
      testData.eventIds.push(result.data.event_insert.id);
      logSuccess(`Event created with ID: ${result.data.event_insert.id}`);
      testResults.passed++;
      return true;
    } else {
      throw new Error('Event creation did not return an ID');
    }
  } catch (error) {
    logError(`Failed to create event: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'CreateEvent', error: error.message });
    return false;
  }
}

/**
 * Test 10: Get Application Events
 */
async function testGetApplicationEvents() {
  logTest('Test 10: Getting application events...');
  
  if (!testData.applicationId) {
    logError('Cannot test - no application ID available');
    testResults.failed++;
    return false;
  }

  try {
    const result = await getApplicationEvents({
      applicationId: testData.applicationId
    });

    if (result.data?.events) {
      logSuccess(`Retrieved ${result.data.events.length} event(s)`);
      if (result.data.events.length > 0) {
        logInfo(`First event: ${result.data.events[0].eventType}`);
      }
      testResults.passed++;
      return true;
    } else {
      throw new Error('Event query did not return data');
    }
  } catch (error) {
    logError(`Failed to get events: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'GetApplicationEvents', error: error.message });
    return false;
  }
}

/**
 * Print test summary
 */
function printSummary() {
  log('\n' + '='.repeat(60), 'cyan');
  log('TEST SUMMARY', 'cyan');
  log('='.repeat(60), 'cyan');
  log(`Total Tests: ${testResults.passed + testResults.failed}`, 'blue');
  log(`Passed: ${testResults.passed}`, 'green');
  log(`Failed: ${testResults.failed}`, 'red');
  
  if (testResults.errors.length > 0) {
    log('\nErrors:', 'yellow');
    testResults.errors.forEach((err, index) => {
      log(`  ${index + 1}. ${err.test}: ${err.error}`, 'red');
    });
  }
  
  log('='.repeat(60) + '\n', 'cyan');
  
  if (testResults.failed === 0) {
    log('🎉 All tests passed!', 'green');
    return 0;
  } else {
    log('❌ Some tests failed. Please check the errors above.', 'red');
    return 1;
  }
}

/**
 * Main test runner
 */
async function runTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('Firebase Data Connect Integration Test', 'cyan');
  log('='.repeat(60), 'cyan');
  
  try {
    // Initialize Firebase Admin
    await initializeFirebaseAdmin();
    
    // Run all tests in sequence
    // Note: Data Connect functions will create their own DataConnect instance internally
    await testCreateUser();
    await testGetUserWithProfile();
    await testUpsertProfile();
    await testCreateResume();
    await testGetResumesByProfile();
    await testCreateApplication();
    await testGetUserApplications();
    await testCreateApplicationPlan();
    await testCreateEvent();
    await testGetApplicationEvents();
    
    // Print summary
    const exitCode = printSummary();
    
    // Note: In a real scenario, you might want to clean up test data
    // For now, we'll leave it for manual inspection
    if (testData.userId) {
      logInfo(`\nTest data created (for manual cleanup):`);
      logInfo(`  User ID: ${testData.userId}`);
      if (testData.profileId) logInfo(`  Profile ID: ${testData.profileId}`);
      if (testData.resumeId) logInfo(`  Resume ID: ${testData.resumeId}`);
      if (testData.applicationId) logInfo(`  Application ID: ${testData.applicationId}`);
      if (testData.applicationPlanId) logInfo(`  Application Plan ID: ${testData.applicationPlanId}`);
      if (testData.eventIds.length > 0) logInfo(`  Event IDs: ${testData.eventIds.join(', ')}`);
    }
    
    process.exit(exitCode);
  } catch (error) {
    logError(`\nFatal error: ${error.message}`);
    logError(error.stack);
    printSummary();
    process.exit(1);
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch((error) => {
    logError(`Unhandled error: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { runTests };

