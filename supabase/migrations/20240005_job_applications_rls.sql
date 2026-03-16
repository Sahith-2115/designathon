CREATE POLICY "Users can view own applications" 
ON job_applications FOR SELECT 
USING (auth.uid() = user_id);
