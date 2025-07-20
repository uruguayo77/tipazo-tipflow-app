-- Add rejections column to community_reports table
ALTER TABLE community_reports ADD COLUMN IF NOT EXISTS rejections INTEGER DEFAULT 0;

-- Create report_rejections table
CREATE TABLE IF NOT EXISTS report_rejections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID NOT NULL REFERENCES community_reports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(report_id, user_id)
);

-- Enable RLS
ALTER TABLE report_rejections ENABLE ROW LEVEL SECURITY;

-- Create policies for report_rejections
CREATE POLICY "Users can view all rejections" ON report_rejections
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own rejections" ON report_rejections
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rejections" ON report_rejections
  FOR DELETE USING (auth.uid() = user_id);

-- Admin policies for report_rejections
CREATE POLICY "Admins can delete any rejection" ON report_rejections
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'master_admin')
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_report_rejections_report_id ON report_rejections(report_id);
CREATE INDEX IF NOT EXISTS idx_report_rejections_user_id ON report_rejections(user_id);
CREATE INDEX IF NOT EXISTS idx_report_rejections_created_at ON report_rejections(created_at);

-- Function to update rejections count
CREATE OR REPLACE FUNCTION update_report_rejections_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE community_reports 
    SET rejections = (
      SELECT COUNT(*) FROM report_rejections 
      WHERE report_id = NEW.report_id
    )
    WHERE id = NEW.report_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE community_reports 
    SET rejections = (
      SELECT COUNT(*) FROM report_rejections 
      WHERE report_id = OLD.report_id
    )
    WHERE id = OLD.report_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update rejections count
DROP TRIGGER IF EXISTS trigger_update_report_rejections_count ON report_rejections;
CREATE TRIGGER trigger_update_report_rejections_count
  AFTER INSERT OR DELETE ON report_rejections
  FOR EACH ROW EXECUTE FUNCTION update_report_rejections_count(); 