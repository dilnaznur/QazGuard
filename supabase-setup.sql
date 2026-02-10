-- QazVerify Supabase Setup
-- Run this in Supabase SQL Editor to create necessary tables

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reports table
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  report JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_job_id ON reports(job_id);

-- Enable Row Level Security (RLS)
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Create policies (allow public read/write for MVP)
-- In production, you'd want more restrictive policies

CREATE POLICY "Allow public insert on jobs"
  ON jobs FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public select on jobs"
  ON jobs FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public update on jobs"
  ON jobs FOR UPDATE
  TO public
  USING (true);

CREATE POLICY "Allow public insert on reports"
  ON reports FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public select on reports"
  ON reports FOR SELECT
  TO public
  USING (true);

-- Create storage bucket for file uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public access to uploads bucket
CREATE POLICY "Allow public uploads"
  ON storage.objects FOR INSERT
  TO public
  WITH CHECK (bucket_id = 'uploads');

CREATE POLICY "Allow public downloads"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'uploads');

-- Auto-delete old jobs (older than 7 days)
-- This keeps your free tier within limits

CREATE OR REPLACE FUNCTION delete_old_jobs()
RETURNS void AS $$
BEGIN
  DELETE FROM jobs
  WHERE created_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (run daily)
-- Note: You'll need to enable pg_cron extension in Supabase dashboard
-- SELECT cron.schedule('delete-old-jobs', '0 0 * * *', 'SELECT delete_old_jobs()');

-- Done! Your Supabase database is ready
