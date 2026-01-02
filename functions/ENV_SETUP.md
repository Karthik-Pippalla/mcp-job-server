# Environment Variables Setup for Firebase Functions

## Local Development (.env file)

Create a `.env` file in the `functions/` directory:

```env
# Database Configuration
DATABASE_URL=postgresql://user:password@host:5432/database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mcp_job_server
DB_USER=postgres
DB_PASSWORD=

# OpenAI API Configuration
OPENAI_API_KEY=sk-your-openai-api-key-here

# JWT Secret (for authentication)
JWT_SECRET=your-jwt-secret-key-here

# Node Environment
NODE_ENV=development
```

**⚠️ Important:** Do NOT include `PORT` in your `.env` file. Firebase Functions reserves `PORT` for internal use. The code defaults to port 8080 for local development, and Firebase Functions manages the port automatically when deployed.

## Firebase Deployment (Environment Config)

For Firebase Functions deployment, use Firebase environment configuration:

### Option 1: Using Firebase Data Connect (Recommended)

If you've set up Firebase Data Connect with PostgreSQL, configure it using Firebase config:

**For this project:**
- **Service ID**: `mcpjobserver`
- **Database Name**: `fdcdb`

```bash
firebase functions:config:set \
  dataconnect.connection_name="chrome-mcp-extension:us-east4:chrome-mcp-extension-instance" \
  dataconnect.database="fdcdb" \
  dataconnect.user="postgres" \
  dataconnect.password="your-password" \
  openai.api_key="sk-your-key" \
  jwt.secret="your-jwt-secret"
```

**Or** using environment variables (via Firebase Secrets):
```bash
firebase functions:secrets:set DATACONNECT_CONNECTION_NAME
# When prompted, enter: chrome-mcp-extension:REGION:INSTANCE_NAME
firebase functions:secrets:set DATACONNECT_DATABASE
# When prompted, enter: fdcdb
firebase functions:secrets:set DATACONNECT_USER
firebase functions:secrets:set DATACONNECT_PASSWORD
```

**Finding your Data Connect connection name:**

The connection name format is: `PROJECT_ID:REGION:INSTANCE_NAME`

You can find it using one of these methods:

**Method 1: Firebase Console (Recommended)**
1. Go to [Firebase Console](https://console.firebase.google.com) → Select your project (`chrome-mcp-extension`)
2. Navigate to **Data Connect** in the left sidebar
3. Click on your service: `mcpjobserver`
4. Click on **"Manage database"** or **"Database"** tab
5. Look for the Cloud SQL instance details - you'll see the connection name in the format: `chrome-mcp-extension:us-east4:chrome-mcp-extension-instance`

**Method 2: Google Cloud Console**
1. Go to [Google Cloud Console](https://console.cloud.google.com) → Select project `chrome-mcp-extension`
2. Navigate to **SQL** → **Instances**
3. Find the instance associated with your Data Connect service
4. Click on the instance → The connection name is displayed at the top (e.g., `chrome-mcp-extension:us-east4:chrome-mcp-extension-instance`)

**Method 3: Firebase CLI**
```bash
# List Data Connect services
firebase dataconnect:services:list

# Get service details (if you have dataconnect.yaml initialized)
firebase dataconnect:services:describe mcpjobserver
```

**Quick setup command**:
```bash
firebase functions:config:set \
  dataconnect.connection_name="chrome-mcp-extension:us-east4:chrome-mcp-extension-instance" \
  dataconnect.database="fdcdb"
```

The code will automatically use the Unix socket connection (`/cloudsql/CONNECTION_NAME`) when running in Firebase Functions, which provides better performance and security.

### Option 2: Using firebase functions:config (Legacy, but still works)

```bash
firebase functions:config:set \
  database.url="postgresql://user:pass@host:5432/db" \
  database.host="your-db-host" \
  database.port="5432" \
  database.name="mcp_job_server" \
  database.user="postgres" \
  database.password="your-password" \
  openai.api_key="sk-your-key" \
  jwt.secret="your-jwt-secret"
```

Then access in code:
```javascript
const config = functions.config();
const dbUrl = config.database.url;
```

### Option 2: Using Firebase Secrets (Recommended for Node.js 10+)

```bash
# Set secrets (will prompt for values)
firebase functions:secrets:set OPENAI_API_KEY
firebase functions:secrets:set DATABASE_URL
firebase functions:secrets:set JWT_SECRET
firebase functions:secrets:set JWT_SECRET
```

Then access in code:
```javascript
const { defineSecret } = require('firebase-functions/params');
const openaiKey = defineSecret('OPENAI_API_KEY');
```

### Option 3: Using Environment Variables (Node.js 10+)

```bash
firebase functions:config:set \
  env.openai_api_key="sk-your-key" \
  env.database_url="postgresql://..." \
  env.jwt_secret="your-secret"
```

## Required Variables

### Database Configuration (choose one approach)

**Firebase Data Connect (Recommended):**
- `DATACONNECT_CONNECTION_NAME` or `dataconnect.connection_name` (in Firebase config) - Format: `chrome-mcp-extension:us-east4:chrome-mcp-extension-instance`
- `DATACONNECT_DATABASE` or `dataconnect.database` (optional, defaults to 'fdcdb')
- `DATACONNECT_USER` or `dataconnect.user` (optional, defaults to 'postgres')
- `DATACONNECT_PASSWORD` or `dataconnect.password`

**Standard PostgreSQL:**
- `DATABASE_URL` or individual DB config (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`)

### Other Required Variables

- `OPENAI_API_KEY` (recommended for AI features)
- `JWT_SECRET` (for authentication tokens)

## Optional Variables

- `NODE_ENV` (set to `production` for production)
- `ALLOWED_ORIGIN` (for CORS restrictions)

