# Database Setup

This directory contains database-related code for the MCP Job Server.

## Files

- `connection.js` - PostgreSQL connection pool setup
- `schema.sql` - Database schema definition
- `migrations/` - Database migration files
- `*.repository.js` - Repository classes for data access

## Setup Instructions

### 1. Install PostgreSQL

Install PostgreSQL (version 12+) on your system.

### 2. Install pgvector Extension

```bash
# On macOS (using Homebrew)
brew install pgvector

# On Ubuntu/Debian
sudo apt-get install postgresql-14-pgvector  # Adjust version number

# Or build from source:
git clone --branch v0.5.1 https://github.com/pgvector/pgvector.git
cd pgvector
make
sudo make install
```

### 3. Create Database

```bash
createdb mcp_job_server
```

### 4. Run Schema

```bash
psql mcp_job_server < src/db/schema.sql
```

Or using the migration:

```bash
psql mcp_job_server < src/db/migrations/001_initial_schema.sql
```

### 5. Configure Environment Variables

Create a `.env` file in the `server/` directory:

```env
# Database Configuration
DATABASE_URL=postgresql://user:password@localhost:5432/mcp_job_server
# OR use individual settings:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=mcp_job_server
DB_USER=your_user
DB_PASSWORD=your_password

# OpenAI API (required for vector embeddings)
OPENAI_API_KEY=your_openai_api_key
```

## Repository Usage

All repositories are located in `src/db/`:

- `user.repository.js` - User authentication and management
- `profile.repository.js` - User profiles
- `resume.repository.js` - Resumes with vector search
- `application.repository.js` - Job applications and plans
- `event.repository.js` - Event logging
- `session.repository.js` - User sessions

## Vector Search

The database uses pgvector for semantic search capabilities. Vector embeddings are automatically generated when:

- Resumes are uploaded (if OpenAI API key is configured)
- Events are logged (optional, can be enabled)

Vector search is available through:

- `ResumeRepository.findSimilar()` - Find similar resumes
- `ResumeRepository.findSimilarById()` - Find resumes similar to a given resume

## Notes

- The database connection pool is initialized on server startup
- If the database is not available, the server will log a warning but continue running (some features will not work)
- Vector embeddings require the OpenAI API key to be set
- All repositories filter data by `user_id` to ensure user isolation

