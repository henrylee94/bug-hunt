-- Bug Hunt — PostgreSQL initialization script
-- This runs automatically when the container is first created.

-- The database is already created by POSTGRES_DB env var.
-- This script adds any initial extensions or configurations.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
