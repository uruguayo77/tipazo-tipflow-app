-- Create report_comments table
CREATE TABLE IF NOT EXISTS public.report_comments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_id UUID NOT NULL REFERENCES public.community_reports(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_report_comments_report_id ON public.report_comments(report_id);
CREATE INDEX IF NOT EXISTS idx_report_comments_user_id ON public.report_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_report_comments_created_at ON public.report_comments(created_at);

-- Enable RLS
ALTER TABLE public.report_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for report_comments
CREATE POLICY "Users can view all report comments" ON public.report_comments
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create report comments" ON public.report_comments
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own report comments" ON public.report_comments
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own report comments" ON public.report_comments
    FOR DELETE USING (auth.uid() = user_id);

-- Admin users can delete any comment
CREATE POLICY "Admins can delete any report comment" ON public.report_comments
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.user_roles 
            WHERE user_id = auth.uid() 
            AND role IN ('admin', 'master_admin')
        )
    );

-- Add comments count to community_reports table
ALTER TABLE public.community_reports 
ADD COLUMN IF NOT EXISTS comments_count INTEGER DEFAULT 0;

-- Function to update comments count
CREATE OR REPLACE FUNCTION update_report_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.community_reports 
        SET comments_count = comments_count + 1 
        WHERE id = NEW.report_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.community_reports 
        SET comments_count = GREATEST(comments_count - 1, 0) 
        WHERE id = OLD.report_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update comments count
CREATE TRIGGER update_report_comments_count_trigger
    AFTER INSERT OR DELETE ON public.report_comments
    FOR EACH ROW EXECUTE FUNCTION update_report_comments_count();

-- Update existing reports comments count
UPDATE public.community_reports 
SET comments_count = (
    SELECT COUNT(*) 
    FROM public.report_comments 
    WHERE report_id = community_reports.id
); 