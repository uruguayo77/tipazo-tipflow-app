-- Create community_threads table
CREATE TABLE community_threads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    is_pinned BOOLEAN DEFAULT FALSE,
    is_main BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_community_threads_creator_id ON community_threads(creator_id);
CREATE INDEX idx_community_threads_created_at ON community_threads(created_at);
CREATE INDEX idx_community_threads_is_pinned ON community_threads(is_pinned);
CREATE INDEX idx_community_threads_is_main ON community_threads(is_main);

-- Enable RLS
ALTER TABLE community_threads ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view all threads"
    ON community_threads
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can create threads if not blocked"
    ON community_threads
    FOR INSERT
    TO authenticated
    WITH CHECK (
        NOT EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid()
            AND (
                profiles.is_blocked = true 
                AND (
                    profiles.blocked_until IS NULL 
                    OR profiles.blocked_until > NOW()
                )
            )
        )
    );

CREATE POLICY "Users can update their own threads"
    ON community_threads
    FOR UPDATE
    TO authenticated
    USING (creator_id = auth.uid())
    WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Users can delete their own threads"
    ON community_threads
    FOR DELETE
    TO authenticated
    USING (creator_id = auth.uid());

-- Create policy for admins to manage all threads (including is_main field)
CREATE POLICY "Admins can manage all threads"
    ON community_threads
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_roles.user_id = auth.uid()
            AND (user_roles.role = 'admin' OR user_roles.role = 'master_admin')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM user_roles
            WHERE user_roles.user_id = auth.uid()
            AND (user_roles.role = 'admin' OR user_roles.role = 'master_admin')
        )
    );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_community_threads_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_community_threads_updated_at
    BEFORE UPDATE ON community_threads
    FOR EACH ROW
    EXECUTE FUNCTION update_community_threads_updated_at(); 