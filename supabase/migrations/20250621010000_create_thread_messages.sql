-- Create thread_messages table
CREATE TABLE thread_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    thread_id UUID NOT NULL REFERENCES community_threads(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_thread_messages_thread_id ON thread_messages(thread_id);
CREATE INDEX idx_thread_messages_user_id ON thread_messages(user_id);
CREATE INDEX idx_thread_messages_created_at ON thread_messages(created_at);

-- Enable RLS
ALTER TABLE thread_messages ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view all messages"
    ON thread_messages
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Users can create messages if not blocked"
    ON thread_messages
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

CREATE POLICY "Users can update their own messages"
    ON thread_messages
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own messages"
    ON thread_messages
    FOR DELETE
    TO authenticated
    USING (user_id = auth.uid());

-- Create policy for admins to manage all messages
CREATE POLICY "Admins can manage all messages"
    ON thread_messages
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
CREATE OR REPLACE FUNCTION update_thread_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_thread_messages_updated_at
    BEFORE UPDATE ON thread_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_thread_messages_updated_at(); 