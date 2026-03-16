CREATE OR REPLACE FUNCTION update_skill_embedding(
  skill_id uuid,
  skill_embedding float[]
)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE skills_inventory 
  SET embedding = skill_embedding::vector
  WHERE id = skill_id;
$$;

CREATE OR REPLACE FUNCTION update_job_embedding(
  job_id uuid,
  job_embedding float[]
)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE jobs 
  SET embedding = job_embedding::vector
  WHERE id = job_id;
$$;
