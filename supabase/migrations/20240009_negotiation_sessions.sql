CREATE TABLE IF NOT EXISTS negotiation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  target_role text,
  industry text,
  years_experience text,
  market_min integer,
  market_max integer,
  market_median integer,
  initial_offer integer,
  user_target integer,
  final_outcome integer,
  outcome_type text,
  messages jsonb DEFAULT '[]',
  overall_score integer,
  anchoring_score integer,
  confidence_score integer,
  strategy_score integer,
  status text DEFAULT 'in_progress',
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE negotiation_sessions 
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own sessions"
ON negotiation_sessions FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
