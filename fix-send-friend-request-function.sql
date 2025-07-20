-- Fix send_friend_request function conflicts
-- Drop all existing versions
DROP FUNCTION IF EXISTS send_friend_request(uuid, uuid, text);
DROP FUNCTION IF EXISTS send_friend_request(uuid, uuid);

-- Create the correct function that returns boolean
CREATE OR REPLACE FUNCTION send_friend_request(p_sender_id UUID, p_receiver_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    -- Check if users exist
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_sender_id) OR
       NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_receiver_id) THEN
        RETURN FALSE;
    END IF;
    
    -- Check if they are the same user
    IF p_sender_id = p_receiver_id THEN
        RETURN FALSE;
    END IF;
    
    -- Check if friendship already exists
    IF EXISTS (
        SELECT 1 FROM friends 
        WHERE (user_id = p_sender_id AND friend_id = p_receiver_id) 
           OR (user_id = p_receiver_id AND friend_id = p_sender_id)
    ) THEN
        RETURN FALSE;
    END IF;
    
    -- Insert friend request
    INSERT INTO friends (user_id, friend_id, status, created_at)
    VALUES (p_sender_id, p_receiver_id, 'pending', NOW())
    ON CONFLICT (user_id, friend_id) DO NOTHING;
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION send_friend_request(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION send_friend_request(UUID, UUID) TO anon; 