# Firebase Data Connect Integration Test

This document describes how to run the Data Connect integration test script to verify that your Firebase Data Connect setup is working correctly.

## Overview

The test script (`test-dataconnect.js`) performs comprehensive testing of your Firebase Data Connect integration by:

1. **Initializing** Firebase Admin and Data Connect
2. **Testing CRUD operations** on all entities:
   - User creation and retrieval
   - Profile creation and retrieval
   - Resume creation and retrieval
   - Application creation and retrieval
   - Application Plan creation
   - Event creation and retrieval
3. **Verifying** that all queries and mutations work correctly
4. **Reporting** test results with detailed error messages

## Prerequisites

1. **Firebase Project Setup**
   - Firebase project initialized with Data Connect
   - Data Connect service `mcpjobserver` deployed
   - Data Connect connector `example` deployed
   - Database schema deployed

   **Deploy Data Connect (if not already deployed):**
   ```bash
   # From the project root directory
   cd dataconnect
   
   # Generate the SDK (if not already generated)
   firebase dataconnect:sdk:generate
   
   # Deploy the Data Connect service and connectors
   firebase deploy --only dataconnect
   ```
   
   This will deploy:
   - The Data Connect service (`mcpjobserver`)
   - The connector (`example`)
   - The database schema

2. **Authentication** (Required for local testing)
   
   You need to authenticate with Firebase/Google Cloud. Choose one of the following methods:

   **Option 1: Service Account Key (Recommended for CI/CD)**
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-key.json"
   ```
   
   To get a service account key:
   1. Go to [Google Cloud Console](https://console.cloud.google.com)
   2. Navigate to IAM & Admin → Service Accounts
   3. Create or select a service account
   4. Create a key (JSON format) and download it
   5. Grant the service account "Firebase Data Connect Admin" role

   **Option 2: gcloud Application Default Credentials (Recommended for local development)**
   ```bash
   gcloud auth application-default login
   ```
   This will open a browser to authenticate with your Google account.

   **Option 3: Firebase Emulator (For testing without real credentials)**
   ```bash
   firebase emulators:start
   ```
   Note: Data Connect may not work with emulators - use this for other Firebase features.

3. **Dependencies**
   - All npm dependencies installed (`npm install` in the `functions/` directory)
   - `firebase-admin` version 13.0.0 or higher (required for Data Connect support)

## Running the Tests

### Option 1: Local Testing (with Service Account)

```bash
cd functions

# Set your service account credentials
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-key.json"

# Run the test
node test-dataconnect.js
```

### Option 2: Firebase Functions Environment

If you're running this from within Firebase Functions (or have Firebase CLI configured):

```bash
cd functions

# Make sure you're logged in to Firebase
firebase login

# Set your Firebase project
firebase use <your-project-id>

# Run the test
node test-dataconnect.js
```

### Option 3: Using Firebase Emulator

```bash
# Start Firebase emulators
firebase emulators:start

# In another terminal, run the test
cd functions
node test-dataconnect.js
```

## Test Coverage

The script tests the following operations:

| Test # | Operation | Description |
|--------|-----------|-------------|
| 1 | `createUser` | Creates a new user with email |
| 2 | `getUserWithProfile` | Retrieves user with associated profile |
| 3 | `upsertProfile` | Creates or updates a user profile |
| 4 | `createResume` | Creates a resume associated with a profile |
| 5 | `getResumesByProfile` | Retrieves all resumes for a profile |
| 6 | `createApplication` | Creates a job application |
| 7 | `getUserApplications` | Retrieves all applications for a user |
| 8 | `createApplicationPlan` | Creates an autofill plan for an application |
| 9 | `createEvent` | Creates an event log entry |
| 10 | `getApplicationEvents` | Retrieves all events for an application |

## Expected Output

On success, you should see:

```
============================================================
Firebase Data Connect Integration Test
============================================================

▶ Initializing Firebase Admin and Data Connect...
✓ Firebase Admin initialized
✓ Data Connect instance created

▶ Test 1: Creating a test user...
✓ User created with ID: <uuid>

▶ Test 2: Getting user with profile...
✓ Retrieved user: test-1234567890@test.local

... (more tests)

============================================================
TEST SUMMARY
============================================================
Total Tests: 10
Passed: 10
Failed: 0
============================================================

🎉 All tests passed!
```

## Troubleshooting

### Error: "Firebase Admin initialization failed" or "Could not load the default credentials"

**Solution**: You need to authenticate with Firebase/Google Cloud. Choose one method:

**Method 1: Service Account Key**
```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/service-account-key.json"
```

**Method 2: gcloud Application Default Credentials**
```bash
gcloud auth application-default login
```

**Method 3: Set Project ID**
```bash
export GCLOUD_PROJECT="your-project-id"
gcloud auth application-default login
```

Make sure your credentials have the necessary permissions:
- Firebase Data Connect Admin role
- Access to the Data Connect service

### Error: "Data Connect instance creation failed"

**Solution**: 
1. Verify your Data Connect service is deployed:
   ```bash
   firebase dataconnect:services:list
   ```
2. Check that the service ID matches `mcpjobserver` in `dataconnect.yaml`
3. Verify the location matches `us-east4` in `dataconnect.yaml`

### Error: "User creation did not return an ID"

**Possible causes**:
- Database connection issues
- Schema not deployed
- Authentication/permission issues

**Solution**:
1. Verify database is accessible
2. Check that schema is deployed:
   ```bash
   firebase dataconnect:schema:deploy
   ```
3. Verify your service account has the necessary permissions

### Error: "Resource ... connector ... was not found"

**Solution**: The Data Connect connector needs to be deployed:
```bash
# From the project root
cd dataconnect

# Generate the SDK
firebase dataconnect:sdk:generate

# Deploy Data Connect
firebase deploy --only dataconnect
```

Make sure you're in the correct Firebase project:
```bash
firebase use chrome-mcp-extension
```

### Error: "Query did not return data"

**Possible causes**:
- Related entity doesn't exist (e.g., querying profile before creating one)
- Database constraints not met
- Query syntax issues

**Solution**: The test script runs tests in sequence, so if an earlier test fails, later tests may also fail. Check the error messages to identify the root cause.

## Test Data Cleanup

The test script creates test data that persists after the tests complete. The script will print the IDs of created test data at the end:

```
Test data created (for manual cleanup):
  User ID: <uuid>
  Profile ID: <uuid>
  Resume ID: <uuid>
  Application ID: <uuid>
  Application Plan ID: <uuid>
  Event IDs: <uuid>, <uuid>
```

You can manually delete this test data from your database if needed, or modify the script to include cleanup logic.

## Adding More Tests

To add additional tests, follow this pattern:

```javascript
async function testYourNewOperation(dataConnect) {
  logTest('Test X: Your test description...');
  
  try {
    const result = await yourOperation(dataConnect, {
      // parameters
    });

    if (result.data?.expectedField) {
      logSuccess('Operation succeeded');
      testResults.passed++;
      return true;
    } else {
      throw new Error('Operation did not return expected data');
    }
  } catch (error) {
    logError(`Failed: ${error.message}`);
    testResults.failed++;
    testResults.errors.push({ test: 'YourTest', error: error.message });
    return false;
  }
}
```

Then add it to the `runTests()` function.

## Integration with CI/CD

You can integrate this test script into your CI/CD pipeline:

```yaml
# Example GitHub Actions workflow
- name: Test Data Connect
  env:
    GOOGLE_APPLICATION_CREDENTIALS: ${{ secrets.GCP_SA_KEY }}
  run: |
    cd functions
    node test-dataconnect.js
```

## See Also

- [Firebase Data Connect Documentation](https://firebase.google.com/docs/data-connect)
- [Data Connect Admin SDK](https://firebase.google.com/docs/data-connect/admin-sdk)
- [Environment Setup Guide](./ENV_SETUP.md)

