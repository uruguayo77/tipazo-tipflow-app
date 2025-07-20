-- Исправление функции get_friends_stats для работы с таблицей friends
CREATE OR REPLACE FUNCTION get_friends_stats(p_user_id uuid)
RETURNS TABLE(
    total_friends integer,
    pending_requests integer,
    sent_requests integer,
    blocked_users integer
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        -- Общее количество друзей (принятые запросы)
        (SELECT COUNT(*) FROM friends 
         WHERE (user_id = p_user_id OR friend_id = p_user_id) 
         AND status = 'accepted') as total_friends,
        
        -- Входящие запросы (другие отправили мне)
        (SELECT COUNT(*) FROM friends 
         WHERE friend_id = p_user_id AND status = 'pending') as pending_requests,
        
        -- Исходящие запросы (я отправил другим)
        (SELECT COUNT(*) FROM friends 
         WHERE user_id = p_user_id AND status = 'pending') as sent_requests,
        
        -- Заблокированные пользователи
        (SELECT COUNT(*) FROM friends 
         WHERE (user_id = p_user_id OR friend_id = p_user_id) 
         AND status = 'blocked') as blocked_users;
END;
$$ LANGUAGE plpgsql; 