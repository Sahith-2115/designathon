-- Interview Questions (global, seeded)
CREATE TABLE IF NOT EXISTS interview_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  question text NOT NULL,
  target_roles text[],
  applicable_break_durations text[],
  difficulty text DEFAULT 'medium',
  tips text,
  created_at timestamptz DEFAULT now()
);

-- Interview Sessions
CREATE TABLE IF NOT EXISTS interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  mode text DEFAULT 'standard',
  target_role text,
  status text DEFAULT 'in_progress',
  overall_score integer,
  clarity_score integer,
  confidence_score integer,
  gap_framing_score integer,
  role_readiness_score integer,
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Interview Answers
CREATE TABLE IF NOT EXISTS interview_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES interview_sessions(id) ON DELETE CASCADE,
  question_id uuid REFERENCES interview_questions(id),
  question_text text,
  answer_text text,
  local_score integer,
  ai_score integer,
  word_count integer,
  has_metrics boolean DEFAULT false,
  has_gap_mention boolean DEFAULT false,
  has_learning_mention boolean DEFAULT false,
  filler_word_count integer DEFAULT 0,
  local_flags text[],
  created_at timestamptz DEFAULT now()
);

-- Interview Feedback (AI generated, one per session)
CREATE TABLE IF NOT EXISTS interview_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES interview_sessions(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  overall_score integer,
  clarity_score integer,
  confidence_score integer,
  gap_framing_score integer,
  role_readiness_score integer,
  strengths jsonb,
  weaknesses jsonb,
  risky_phrases jsonb,
  recruiter_impression text,
  improved_answers jsonb,
  next_steps jsonb,
  gap_narrative_rating text,
  gap_narrative_feedback text,
  created_at timestamptz DEFAULT now()
);

-- ── RLS ────────────────────────────────────────────────────────────────────────

ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_feedback ENABLE ROW LEVEL SECURITY;

-- interview_questions: any authenticated user can read
CREATE POLICY "Authenticated users can read questions"
  ON interview_questions FOR SELECT
  TO authenticated USING (true);

-- interview_sessions
CREATE POLICY "Users manage own sessions"
  ON interview_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- interview_answers: access via session ownership
CREATE POLICY "Users manage own answers"
  ON interview_answers FOR ALL
  USING (
    session_id IN (
      SELECT id FROM interview_sessions WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    session_id IN (
      SELECT id FROM interview_sessions WHERE user_id = auth.uid()
    )
  );

-- interview_feedback
CREATE POLICY "Users manage own feedback"
  ON interview_feedback FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── Indexes ────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_answers_session ON interview_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_feedback_session ON interview_feedback(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_feedback_user ON interview_feedback(user_id);
