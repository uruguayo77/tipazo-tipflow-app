-- Test friend requests functionality
-- Replace with actual user IDs from your database

-- Test get_friend_requests function
SELECT 
    'Testing get_friend_requests function' as test_description,
    * 
FROM get_friend_requests('3dda7298-618f-49d4-b7a3-10560bec8932', 10, 0);

-- Test profiles data
SELECT 
    'Testing profiles data' as test_description,
    id, 
    username, 
    full_name, 
    avatar_url,
    email
FROM profiles 
WHERE id IN (
    SELECT requester_id 
    FROM get_friend_requests('3dda7298-618f-49d4-b7a3-10560bec8932', 10, 0)
);

-- Test friends table
SELECT 
    'Testing friends table' as test_description,
    f.*,
    p.username as requester_username,
    p.full_name as requester_full_name
FROM friends f
JOIN profiles p ON f.user_id = p.id
WHERE f.status = 'pending'
LIMIT 5; 