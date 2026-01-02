# Firebase Functions - MCP Job Server

This directory contains the Firebase Cloud Functions deployment of the MCP Job Server.

## Structure

```
functions/
├── index.js          # Firebase Functions entry point
├── package.json      # Firebase Functions dependencies
├── src/              # Server source code (copied from server/src/)
│   ├── agents/
│   ├── config/
│   ├── db/
│   ├── middleware/
│   ├── routes/
│   └── ...
└── .env.example      # Environment variables template
```

## Local Development

1. **Install dependencies:**
   ```bash
   cd functions
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

3. **Run locally (standalone):**
   ```bash
   npm run dev
   ```

4. **Run with Firebase Emulator:**
   ```bash
   npm run serve
   # or from project root:
   firebase emulators:start --only functions
   ```

## Deployment

### Prerequisites

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize Firebase project (if not done):
   ```bash
   firebase init functions
   ```

4. Set up Firebase project:
   ```bash
   # Copy .firebaserc.example to .firebaserc
   cp ../.firebaserc.example ../.firebaserc
   # Edit .firebaserc with your Firebase project ID
   ```

### Set Environment Variables

Firebase Functions uses `firebase functions:config` for environment variables:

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

Or use Firebase Functions environment config (recommended for Node.js 10+):
```bash
firebase functions:secrets:set OPENAI_API_KEY
firebase functions:secrets:set DATABASE_URL
firebase functions:secrets:set JWT_SECRET
```

### Deploy

```bash
# From project root
firebase deploy --only functions

# Or from functions directory
npm run deploy
```

After deployment, your API will be available at:
```
https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/api
```

## Database Setup

Firebase Functions doesn't provide PostgreSQL. You need:

1. **Cloud SQL** (recommended for Google Cloud):
   - Create a Cloud SQL PostgreSQL instance
   - Configure connection in Firebase Functions
   - Use Cloud SQL Proxy or private IP

2. **External PostgreSQL**:
   - Use services like Supabase, Neon, Railway, or Render
   - Update `DATABASE_URL` in environment variables
   - Ensure firewall allows Firebase Functions IPs

## Testing

Test the deployed function:
```bash
curl https://us-central1-YOUR_PROJECT_ID.cloudfunctions.net/api/health
```

## Monitoring

View logs:
```bash
firebase functions:log
```

Or in Firebase Console:
- Go to Functions → Logs

## Troubleshooting

1. **Cold starts**: First request may be slow. Consider Cloud Run for better performance.

2. **Database connection**: Ensure your database is accessible from Firebase Functions (Cloud SQL or public IP with firewall rules).

3. **Timeout**: Default timeout is 60 seconds. Increase if needed in `firebase.json`.

4. **Memory**: Default is 256MB. Increase if needed for large resume processing.


