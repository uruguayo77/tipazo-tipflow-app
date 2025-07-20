-- Fix get_friend_requests function to show both incoming and outgoing requests
DROP FUNCTION IF EXISTS get_friend_requests(uuid, integer, integer);
DROP FUNCTION IF EXISTS get_friend_requests(uuid);

-- Function to get ALL friend requests (incoming and outgoing) for a user
CREATE OR REPLACE FUNCTION get_friend_requests(p_user_id UUID, p_limit INTEGER DEFAULT 50, p_offset INTEGER DEFAULT 0)
RETURNS TABLE (
    id UUID,
    requester_id UUID,
    requester_username VARCHAR(50),
    requester_full_name VARCHAR(100),
    requester_avatar_url TEXT,
    requester_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    mutual_friends_count INTEGER,
    request_type TEXT -- 'incoming' or 'outgoing'
) AS $$
BEGIN
    RETURN QUERY
    -- Incoming requests (others sent to me)
    SELECT 
        f.id,
        f.user_id as requester_id,
        COALESCE(p.username, '') as requester_username,
        COALESCE(p.full_name, '') as requester_full_name,
        p.avatar_url as requester_avatar_url,
        p.email as requester_email,
        f.created_at,
        0 as mutual_friends_count, -- TODO: implement mutual friends count
        'incoming'::TEXT as request_type
    FROM friends f
    JOIN profiles p ON f.user_id = p.id
    WHERE f.friend_id = p_user_id AND f.status = 'pending'
    
    UNION ALL
    
    -- Outgoing requests (I sent to others)
    SELECT 
        f.id,
        f.friend_id as requester_id,
        COALESCE(p.username, '') as requester_username,
        COALESCE(p.full_name, '') as requester_full_name,
        p.avatar_url as requester_avatar_url,
        p.email as requester_email,
        f.created_at,
        0 as mutual_friends_count,
        'outgoing'::TEXT as request_type
    FROM friends f
    JOIN profiles p ON f.friend_id = p.id
    WHERE f.user_id = p_user_id AND f.status = 'pending'
    
    ORDER BY created_at DESC
    LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_friend_requests(UUID, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_friend_requests(UUID, INTEGER, INTEGER) TO anon; 