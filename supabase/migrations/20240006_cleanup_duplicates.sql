DELETE FROM skill_gap_reports
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id) id
  FROM skill_gap_reports
  ORDER BY user_id, generated_at DESC
);

DELETE FROM skills_inventory
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id, skill_name) id
  FROM skills_inventory
  ORDER BY user_id, skill_name, created_at DESC
);
