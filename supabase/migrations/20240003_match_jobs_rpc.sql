-- =============================================================================
-- Migration: Create vector similarity search RPC for Job Matching
-- =============================================================================

CREATE OR REPLACE FUNCTION match_jobs(
  user_embedding vector(768),
  match_count int DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  industry text,
  work_mode text,
  experience_level text,
  location text,
  salary_range text,
  returnship_friendly boolean,
  employer_id uuid,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    j.id, j.title, j.description, j.industry,
    j.work_mode, j.experience_level, j.location,
    j.salary_range, j.returnship_friendly, j.employer_id,
    1 - (j.embedding <=> user_embedding) as similarity
  FROM jobs j
  WHERE j.embedding IS NOT NULL
  ORDER BY j.embedding <=> user_embedding
  LIMIT match_count;
$$;
