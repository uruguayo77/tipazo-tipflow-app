-- Friends System Database Schema
-- Complete setup for friends functionality

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing functions first to avoid parameter name conflicts
DROP FUNCTION IF EXISTS accept_friend_request(uuid, uuid);
DROP FUNCTION IF EXISTS decline_friend_request(uuid, uuid);
DROP FUNCTION IF EXISTS remove_friend(uuid, uuid);
DROP FUNCTION IF EXISTS block_user(uuid, uuid);
DROP FUNCTION IF EXISTS unblock_user(uuid, uuid);
DROP FUNCTION IF EXISTS send_friend_request(uuid, uuid);
DROP FUNCTION IF EXISTS get_friend_requests(uuid);
DROP FUNCTION IF EXISTS get_friends_list(uuid);
DROP FUNCTION IF EXISTS get_blocked_users(uuid);
DROP FUNCTION IF EXISTS search_users(text, uuid);
DROP FUNCTION IF EXISTS get_user_stats(uuid);
DROP FUNCTION IF EXISTS get_friend_suggestions(uuid);
DROP FUNCTION IF EXISTS check_friendship_status(uuid, uuid);
DROP FUNCTION IF EXISTS get_mutual_friends(uuid, uuid);

-- Create friends table
CREATE TABLE IF NOT EXISTS friends (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    friend_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'accepted', 'blocked')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, friend_id)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_friends_user_id ON friends(user_id);
CREATE INDEX IF NOT EXISTS idx_friends_friend_id ON friends(friend_id);
CREATE INDEX IF NOT EXISTS idx_friends_status ON friends(status);
CREATE INDEX IF NOT EXISTS idx_friends_user_status ON friends(user_id, status);

-- Check if username column exists before adding it
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'username') THEN
        ALTER TABLE profiles ADD COLUMN username VARCHAR(50) UNIQUE;
    END IF;
END $$;

-- Check if full_name column exists before adding it
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'full_name') THEN
        ALTER TABLE profiles ADD COLUMN full_name VARCHAR(100);
    END IF;
END $$;

-- Add unique constraint on username if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE table_name = 'profiles' AND constraint_name = 'profiles_username_key') THEN
        ALTER TABLE profiles ADD CONSTRAINT profiles_username_key UNIQUE (username);
    END IF;
END $$;

-- Create index on username for search performance
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);

-- Enable Row Level Security
ALTER TABLE friends ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own friends" ON friends;
DROP POLICY IF EXISTS "Users can manage their own friend requests" ON friends;

-- Create RLS policies
CREATE POLICY "Users can view their own friends" ON friends
    FOR SELECT USING (user_id = auth.uid() OR friend_id = auth.uid());

CREATE POLICY "Users can manage their own friend requests" ON friends
    FOR ALL USING (user_id = auth.uid() OR friend_id = auth.uid());

-- Function to send friend request
CREATE OR REPLACE FUNCTION send_friend_request(p_sender_id UUID, p_receiver_id UUID)
RETURNS JSON AS $$
DECLARE
    existing_request friends%ROWTYPE;
BEGIN
    -- Check if users are the same
    IF p_sender_id = p_receiver_id THEN
        RETURN json_build_object('success', false, 'message', 'Cannot send friend request to yourself');
    END IF;
    
    -- Check if friendship already exists
    SELECT * INTO existing_request FROM friends 
    WHERE (user_id = p_sender_id AND friend_id = p_receiver_id) 
       OR (user_id = p_receiver_id AND friend_id = p_sender_id);
    
    IF existing_request.id IS NOT NULL THEN
        IF existing_request.status = 'accepted' THEN
            RETURN json_build_object('success', false, 'message', 'Already friends');
        ELSIF existing_request.status = 'pending' THEN
            RETURN json_build_object('success', false, 'message', 'Friend request already sent');
        ELSIF existing_request.status = 'blocked' THEN
            RETURN json_build_object('success', false, 'message', 'User is blocked');
        END IF;
    END IF;
    
    -- Insert new friend request
    INSERT INTO friends (user_id, friend_id, status)
    VALUES (p_sender_id, p_receiver_id, 'pending');
    
    RETURN json_build_object('success', true, 'message', 'Friend request sent');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to accept friend request
CREATE OR REPLACE FUNCTION accept_friend_request(p_request_id UUID, p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    friend_request friends%ROWTYPE;
BEGIN
    -- Get the friend request
    SELECT * INTO friend_request FROM friends 
    WHERE id = p_request_id AND friend_id = p_user_id AND status = 'pending';
    
    IF friend_request.id IS NULL THEN
        RETURN json_build_object('success', false, 'message', 'Friend request not found');
    END IF;
    
    -- Update status to accepted
    UPDATE friends SET status = 'accepted', updated_at = NOW()
    WHERE id = p_request_id;
    
    -- Create reciprocal friendship
    INSERT INTO friends (user_id, friend_id, status)
    VALUES (p_user_id, friend_request.user_id, 'accepted')
    ON CONFLICT (user_id, friend_id) DO UPDATE SET status = 'accepted', updated_at = NOW();
    
    RETURN json_build_object('success', true, 'message', 'Friend request accepted');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to decline friend request
CREATE OR REPLACE FUNCTION decline_friend_request(p_request_id UUID, p_user_id UUID)
RETURNS JSON AS $$
BEGIN
    DELETE FROM friends 
    WHERE id = p_request_id AND friend_id = p_user_id AND status = 'pending';
    
    IF FOUND THEN
        RETURN json_build_object('success', true, 'message', 'Friend request declined');
    ELSE
        RETURN json_build_object('success', false, 'message', 'Friend request not found');
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to remove friend
CREATE OR REPLACE FUNCTION remove_friend(p_user_id UUID, p_friend_id UUID)
RETURNS JSON AS $$
BEGIN
    DELETE FROM friends 
    WHERE (user_id = p_user_id AND friend_id = p_friend_id AND status = 'accepted')
       OR (user_id = p_friend_id AND friend_id = p_user_id AND status = 'accepted');
    
    IF FOUND THEN
        RETURN json_build_object('success', true, 'message', 'Friend removed');
    ELSE
        RETURN json_build_object('success', false, 'message', 'Friendship not found');
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to block user
CREATE OR REPLACE FUNCTION block_user(p_blocker_id UUID, p_blocked_id UUID)
RETURNS JSON AS $$
BEGIN
    -- Remove any existing friendship
    DELETE FROM friends 
    WHERE (user_id = p_blocker_id AND friend_id = p_blocked_id)
       OR (user_id = p_blocked_id AND friend_id = p_blocker_id);
    
    -- Add block entry
    INSERT INTO friends (user_id, friend_id, status)
    VALUES (p_blocker_id, p_blocked_id, 'blocked')
    ON CONFLICT (user_id, friend_id) DO UPDATE SET status = 'blocked', updated_at = NOW();
    
    RETURN json_build_object('success', true, 'message', 'User blocked');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to unblock user
CREATE OR REPLACE FUNCTION unblock_user(p_blocker_id UUID, p_blocked_id UUID)
RETURNS JSON AS $$
BEGIN
    DELETE FROM friends 
    WHERE user_id = p_blocker_id AND friend_id = p_blocked_id AND status = 'blocked';
    
    IF FOUND THEN
        RETURN json_build_object('success', true, 'message', 'User unblocked');
    ELSE
        RETURN json_build_object('success', false, 'message', 'User was not blocked');
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get friend requests
CREATE OR REPLACE FUNCTION get_friend_requests(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    user_id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        f.id,
        f.user_id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url,
        f.created_at
    FROM friends f
    JOIN profiles p ON f.user_id = p.id
    WHERE f.friend_id = p_user_id AND f.status = 'pending'
    ORDER BY f.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get friends list
CREATE OR REPLACE FUNCTION get_friends_list(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url,
        f.created_at
    FROM friends f
    JOIN profiles p ON (
        CASE 
            WHEN f.user_id = p_user_id THEN f.friend_id 
            ELSE f.user_id 
        END
    ) = p.id
    WHERE (f.user_id = p_user_id OR f.friend_id = p_user_id) 
      AND f.status = 'accepted'
    ORDER BY f.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get blocked users
CREATE OR REPLACE FUNCTION get_blocked_users(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url,
        f.created_at
    FROM friends f
    JOIN profiles p ON f.friend_id = p.id
    WHERE f.user_id = p_user_id AND f.status = 'blocked'
    ORDER BY f.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search users
CREATE OR REPLACE FUNCTION search_users(p_search_term TEXT, p_current_user_id UUID)
RETURNS TABLE (
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT,
    friendship_status VARCHAR(20)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url,
        COALESCE(
            CASE 
                WHEN f.status = 'accepted' THEN 'friends'
                WHEN f.status = 'pending' AND f.user_id = p_current_user_id THEN 'request_sent'
                WHEN f.status = 'pending' AND f.friend_id = p_current_user_id THEN 'request_received'
                WHEN f.status = 'blocked' THEN 'blocked'
                ELSE 'none'
            END, 
            'none'
        ) as friendship_status
    FROM profiles p
    LEFT JOIN friends f ON (
        (f.user_id = p_current_user_id AND f.friend_id = p.id) OR
        (f.friend_id = p_current_user_id AND f.user_id = p.id)
    )
    WHERE p.id != p_current_user_id
      AND (
        LOWER(COALESCE(p.username, '')) LIKE LOWER('%' || p_search_term || '%') OR
        LOWER(COALESCE(p.full_name, '')) LIKE LOWER('%' || p_search_term || '%')
      )
    ORDER BY 
        CASE WHEN LOWER(COALESCE(p.username, '')) LIKE LOWER(p_search_term || '%') THEN 1 ELSE 2 END,
        COALESCE(p.username, ''),
        COALESCE(p.full_name, '')
    LIMIT 20;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user stats
CREATE OR REPLACE FUNCTION get_user_stats(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    friends_count INTEGER;
    pending_requests INTEGER;
    blocked_count INTEGER;
BEGIN
    -- Count friends
    SELECT COUNT(*) INTO friends_count
    FROM friends
    WHERE (user_id = p_user_id OR friend_id = p_user_id) AND status = 'accepted';
    
    -- Count pending requests received
    SELECT COUNT(*) INTO pending_requests
    FROM friends
    WHERE friend_id = p_user_id AND status = 'pending';
    
    -- Count blocked users
    SELECT COUNT(*) INTO blocked_count
    FROM friends
    WHERE user_id = p_user_id AND status = 'blocked';
    
    RETURN json_build_object(
        'friends_count', friends_count,
        'pending_requests', pending_requests,
        'blocked_count', blocked_count
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get friend suggestions
CREATE OR REPLACE FUNCTION get_friend_suggestions(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT,
    mutual_friends INTEGER
) AS $$
BEGIN
    RETURN QUERY
    WITH user_friends AS (
        SELECT CASE 
            WHEN f.user_id = p_user_id THEN f.friend_id 
            ELSE f.user_id 
        END as friend_id
        FROM friends f
        WHERE (f.user_id = p_user_id OR f.friend_id = p_user_id) 
          AND f.status = 'accepted'
    ),
    potential_friends AS (
        SELECT 
            CASE 
                WHEN f.user_id IN (SELECT friend_id FROM user_friends) THEN f.friend_id
                ELSE f.user_id
            END as suggested_id,
            COUNT(*) as mutual_count
        FROM friends f
        WHERE f.status = 'accepted'
          AND (f.user_id IN (SELECT friend_id FROM user_friends) OR 
               f.friend_id IN (SELECT friend_id FROM user_friends))
          AND f.user_id != p_user_id 
          AND f.friend_id != p_user_id
        GROUP BY suggested_id
    )
    SELECT 
        p.id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url,
        pf.mutual_count::INTEGER as mutual_friends
    FROM potential_friends pf
    JOIN profiles p ON pf.suggested_id = p.id
    LEFT JOIN friends existing ON (
        (existing.user_id = p_user_id AND existing.friend_id = p.id) OR
        (existing.friend_id = p_user_id AND existing.user_id = p.id)
    )
    WHERE existing.id IS NULL  -- Not already friends or blocked
    ORDER BY pf.mutual_count DESC, COALESCE(p.username, '')
    LIMIT 10;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check friendship status
CREATE OR REPLACE FUNCTION check_friendship_status(p_user1_id UUID, p_user2_id UUID)
RETURNS TEXT AS $$
DECLARE
    friendship_record friends%ROWTYPE;
BEGIN
    SELECT * INTO friendship_record FROM friends 
    WHERE (user_id = p_user1_id AND friend_id = p_user2_id) 
       OR (user_id = p_user2_id AND friend_id = p_user1_id);
    
    IF friendship_record.id IS NULL THEN
        RETURN 'none';
    ELSE
        RETURN friendship_record.status;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get mutual friends
CREATE OR REPLACE FUNCTION get_mutual_friends(p_user1_id UUID, p_user2_id UUID)
RETURNS TABLE (
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(100),
    avatar_url TEXT
) AS $$
BEGIN
    RETURN QUERY
    WITH user1_friends AS (
        SELECT CASE 
            WHEN f.user_id = p_user1_id THEN f.friend_id 
            ELSE f.user_id 
        END as friend_id
        FROM friends f
        WHERE (f.user_id = p_user1_id OR f.friend_id = p_user1_id) 
          AND f.status = 'accepted'
    ),
    user2_friends AS (
        SELECT CASE 
            WHEN f.user_id = p_user2_id THEN f.friend_id 
            ELSE f.user_id 
        END as friend_id
        FROM friends f
        WHERE (f.user_id = p_user2_id OR f.friend_id = p_user2_id) 
          AND f.status = 'accepted'
    )
    SELECT 
        p.id,
        COALESCE(p.username, '') as username,
        COALESCE(p.full_name, '') as full_name,
        p.avatar_url
    FROM user1_friends u1
    JOIN user2_friends u2 ON u1.friend_id = u2.friend_id
    JOIN profiles p ON u1.friend_id = p.id
    ORDER BY COALESCE(p.username, '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT ALL ON friends TO authenticated; 