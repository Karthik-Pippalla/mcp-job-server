-- MCP Job Server Database Schema
-- PostgreSQL with pgvector extension

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Users table (authentication & user management)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- NULL for OAuth/external auth
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Job Applicants table (one-to-one with users)
-- Stores complete applicant data from resume + filled forms
CREATE TABLE IF NOT EXISTS job_applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    
    -- Core Identity
    first_name VARCHAR(255) NOT NULL,
    middle_name VARCHAR(255),
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    
    -- Address (stored as JSONB)
    address JSONB NOT NULL,
    
    -- Online Profiles
    linkedin_url VARCHAR(500),
    github_url VARCHAR(500),
    portfolio_url VARCHAR(500),
    personal_website VARCHAR(500),
    
    -- Documents
    resume_file_url VARCHAR(500),
    cover_letter_text TEXT,
    
    -- Work Authorization (US-specific)
    authorized_to_work_in_us BOOLEAN NOT NULL DEFAULT false,
    requires_sponsorship BOOLEAN NOT NULL DEFAULT false,
    visa_type VARCHAR(50),
    visa_expiry_date DATE,
    
    -- Education (stored as JSONB array)
    education JSONB NOT NULL DEFAULT '[]',
    
    -- Work Experience (stored as JSONB array)
    work_experience JSONB NOT NULL DEFAULT '[]',
    
    -- Skills (stored as JSONB array)
    skills JSONB NOT NULL DEFAULT '[]',
    
    -- Certifications (stored as JSONB array)
    certifications JSONB DEFAULT '[]',
    
    -- References (stored as JSONB array)
    applicant_references JSONB DEFAULT '[]',
    
    -- Job Preferences
    desired_job_title VARCHAR(255),
    desired_salary_min INTEGER,
    desired_salary_max INTEGER,
    willing_to_relocate BOOLEAN,
    willing_to_travel BOOLEAN,
    remote_preference VARCHAR(20),
    
    -- EEO / Compliance (Optional)
    gender VARCHAR(20),
    race_ethnicity VARCHAR(50),
    veteran_status VARCHAR(20),
    disability_status VARCHAR(20),
    
    -- Legal Declarations
    previously_employed_here BOOLEAN,
    has_criminal_record BOOLEAN,
    criminal_record_explanation TEXT,
    agree_to_terms BOOLEAN NOT NULL DEFAULT false,
    electronic_signature VARCHAR(500),
    signature_date DATE,
    
    -- Dynamic / Unknown Fields (stored as JSONB array)
    custom_fields JSONB DEFAULT '[]',
    
    -- Vector Embedding for RAG (1536 dimensions for text-embedding-3-small)
    embedding vector(1536),
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_job_applicants_user_id ON job_applicants(user_id);
CREATE INDEX IF NOT EXISTS idx_job_applicants_email ON job_applicants(email);
CREATE INDEX IF NOT EXISTS idx_job_applicants_embedding ON job_applicants USING ivfflat (embedding vector_cosine_ops) WHERE embedding IS NOT NULL;

-- Applications table (many-to-one with users)
-- Stores all jobs user has applied to
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    company_name VARCHAR(255) NOT NULL,
    job_title VARCHAR(255),
    page_url TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    applied_date DATE,
    response_date DATE,
    stage VARCHAR(50),
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_company_name ON applications(company_name);
CREATE INDEX IF NOT EXISTS idx_applications_applied_date ON applications(applied_date);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to auto-update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_job_applicants_updated_at BEFORE UPDATE ON job_applicants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
