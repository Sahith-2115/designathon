-- Explicitly fix Interview Prep table cascades for older database states
-- This ensures that deleting an interview_session record automatically 
-- cleans up all associated answers and feedback.

-- 1. Fix interview_answers
ALTER TABLE interview_answers 
DROP CONSTRAINT IF EXISTS interview_answers_session_id_fkey,
ADD CONSTRAINT interview_answers_session_id_fkey 
  FOREIGN KEY (session_id) 
  REFERENCES interview_sessions(id) 
  ON DELETE CASCADE;

-- 2. Fix interview_feedback
ALTER TABLE interview_feedback 
DROP CONSTRAINT IF EXISTS interview_feedback_session_id_fkey,
ADD CONSTRAINT interview_feedback_session_id_fkey 
  FOREIGN KEY (session_id) 
  REFERENCES interview_sessions(id) 
  ON DELETE CASCADE;
