-- Fix get_friend_requests function to return correct field names
DROP FUNCTION IF EXISTS get_friend_requests(uuid, integer, integer);
DROP FUNCTION IF EXISTS get_friend_requests(uuid);

-- Function to get friend requests (incoming requests for a user)
CREATE OR REPLACE FUNCTION get_friend_requests(p_user_id UUID, p_limit INTEGER DEFAULT 50, p_offset INTEGER DEFAULT 0)
RETURNS TABLE (
    id UUID,
    requester_id UUID,
    requester_username VARCHAR(50),
    requester_full_name VARCHAR(100),
    requester_avatar_url TEXT,
    requester_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    mutual_friends_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        f.id,
        f.user_id as requester_id,
        COALESCE(p.username, '') as requester_username,
        COALESCE(p.full_name, '') as requester_full_name,
        p.avatar_url as requester_avatar_url,
        p.email as requester_email,
        f.created_at,
        0 as mutual_friends_count  -- TODO: implement mutual friends count
    FROM friends f
    JOIN profiles p ON f.user_id = p.id
    WHERE f.friend_id = p_user_id AND f.status = 'pending'
    ORDER BY f.created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_friend_requests(UUID, INTEGER, INTEGER) TO authenticated; 