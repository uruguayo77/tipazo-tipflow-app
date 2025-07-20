-- =============================================
-- СИСТЕМА ДРУЗЕЙ ДЛЯ RADAR
-- =============================================

-- 1. Создание таблицы дружеских связей
CREATE TABLE IF NOT EXISTS friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    friend_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked', 'declined')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Предотвращаем дублирование записей
    UNIQUE(user_id, friend_id),
    
    -- Предотвращаем добавление самого себя в друзья
    CHECK (user_id != friend_id)
);

-- 2. Создание индексов для оптимизации
CREATE INDEX IF NOT EXISTS idx_friendships_user_id ON friendships(user_id);
CREATE INDEX IF NOT EXISTS idx_friendships_friend_id ON friendships(friend_id);
CREATE INDEX IF NOT EXISTS idx_friendships_status ON friendships(status);
CREATE INDEX IF NOT EXISTS idx_friendships_created_at ON friendships(created_at DESC);

-- 3. Создание функции для обновления updated_at
CREATE OR REPLACE FUNCTION update_friendships_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Создание триггера для автоматического обновления updated_at
CREATE TRIGGER trigger_friendships_updated_at
    BEFORE UPDATE ON friendships
    FOR EACH ROW
    EXECUTE FUNCTION update_friendships_updated_at();

-- 5. Функция для отправки запроса на дружбу
CREATE OR REPLACE FUNCTION send_friend_request(
    p_requester_id UUID,
    p_addressee_id UUID,
    p_message TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    friendship_id UUID;
    existing_friendship_id UUID;
BEGIN
    -- Проверяем, что пользователь не добавляет сам себя
    IF p_requester_id = p_addressee_id THEN
        RAISE EXCEPTION 'Cannot send friend request to yourself';
    END IF;
    
    -- Проверяем, не существует ли уже запрос или дружба
    SELECT id INTO existing_friendship_id
    FROM friendships
    WHERE (user_id = p_requester_id AND friend_id = p_addressee_id)
       OR (user_id = p_addressee_id AND friend_id = p_requester_id);
    
    IF existing_friendship_id IS NOT NULL THEN
        RAISE EXCEPTION 'Friendship request already exists';
    END IF;
    
    -- Создаем запрос на дружбу
    INSERT INTO friendships (user_id, friend_id, status)
    VALUES (p_requester_id, p_addressee_id, 'pending')
    RETURNING id INTO friendship_id;
    
    -- Создаем уведомление для получателя
    PERFORM create_notification(
        p_addressee_id,
        'follow',
        'profile',
        p_requester_id,
        p_requester_id,
        'sent you a friend request',
        jsonb_build_object('message', p_message)
    );
    
    RETURN friendship_id;
END;
$$ LANGUAGE plpgsql;

-- 6. Функция для принятия запроса на дружбу
CREATE OR REPLACE FUNCTION accept_friend_request(
    p_friendship_id UUID,
    p_user_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    friendship_record RECORD;
BEGIN
    -- Получаем запись о дружбе
    SELECT * INTO friendship_record
    FROM friendships
    WHERE id = p_friendship_id
      AND friend_id = p_user_id
      AND status = 'pending';
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Friend request not found or already processed';
    END IF;
    
    -- Обновляем статус на принятый
    UPDATE friendships
    SET status = 'accepted',
        updated_at = NOW()
    WHERE id = p_friendship_id;
    
    -- Создаем обратную связь (взаимная дружба)
    INSERT INTO friendships (user_id, friend_id, status)
    VALUES (friendship_record.friend_id, friendship_record.user_id, 'accepted')
    ON CONFLICT (user_id, friend_id) DO UPDATE SET
        status = 'accepted',
        updated_at = NOW();
    
    -- Создаем уведомление для отправителя
    PERFORM create_notification(
        friendship_record.user_id,
        'follow',
        'profile',
        friendship_record.friend_id,
        friendship_record.friend_id,
        'accepted your friend request',
        jsonb_build_object()
    );
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 7. Функция для отклонения запроса на дружбу
CREATE OR REPLACE FUNCTION decline_friend_request(
    p_friendship_id UUID,
    p_user_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    friendship_record RECORD;
BEGIN
    -- Получаем запись о дружбе
    SELECT * INTO friendship_record
    FROM friendships
    WHERE id = p_friendship_id
      AND friend_id = p_user_id
      AND status = 'pending';
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Friend request not found or already processed';
    END IF;
    
    -- Обновляем статус на отклонённый
    UPDATE friendships
    SET status = 'declined',
        updated_at = NOW()
    WHERE id = p_friendship_id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 8. Функция для удаления друга
CREATE OR REPLACE FUNCTION remove_friend(
    p_user_id UUID,
    p_friend_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Удаляем обе записи о дружбе
    DELETE FROM friendships
    WHERE (user_id = p_user_id AND friend_id = p_friend_id)
       OR (user_id = p_friend_id AND friend_id = p_user_id);
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 9. Функция для блокировки пользователя
CREATE OR REPLACE FUNCTION block_user(
    p_user_id UUID,
    p_blocked_user_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Удаляем существующие записи о дружбе
    DELETE FROM friendships
    WHERE (user_id = p_user_id AND friend_id = p_blocked_user_id)
       OR (user_id = p_blocked_user_id AND friend_id = p_user_id);
    
    -- Создаем запись о блокировке
    INSERT INTO friendships (user_id, friend_id, status)
    VALUES (p_user_id, p_blocked_user_id, 'blocked')
    ON CONFLICT (user_id, friend_id) DO UPDATE SET
        status = 'blocked',
        updated_at = NOW();
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 10. Функция для разблокировки пользователя
CREATE OR REPLACE FUNCTION unblock_user(
    p_user_id UUID,
    p_blocked_user_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Удаляем запись о блокировке
    DELETE FROM friendships
    WHERE user_id = p_user_id 
      AND friend_id = p_blocked_user_id 
      AND status = 'blocked';
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 11. Функция для получения друзей пользователя
CREATE OR REPLACE FUNCTION get_user_friends(
    p_user_id UUID,
    p_status VARCHAR(20) DEFAULT 'accepted',
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    friend_id UUID,
    friend_username TEXT,
    friend_full_name TEXT,
    friend_avatar_url TEXT,
    friend_email TEXT,
    status VARCHAR(20),
    is_online BOOLEAN,
    last_seen TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    mutual_friends_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        f.id,
        f.friend_id,
        COALESCE(p.username, p.email) as friend_username,
        p.full_name as friend_full_name,
        p.avatar_url as friend_avatar_url,
        p.email as friend_email,
        f.status,
        p.is_online,
        p.last_seen,
        f.created_at,
        -- Подсчет взаимных друзей
        (SELECT COUNT(*)
         FROM friendships f1
         JOIN friendships f2 ON f1.friend_id = f2.friend_id
         WHERE f1.user_id = p_user_id 
           AND f2.user_id = f.friend_id
           AND f1.status = 'accepted'
           AND f2.status = 'accepted'
           AND f1.friend_id != f.friend_id
        ) as mutual_friends_count
    FROM friendships f
    LEFT JOIN profiles p ON f.friend_id = p.id
    WHERE f.user_id = p_user_id
      AND (p_status = 'all' OR f.status = p_status)
    ORDER BY f.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- 12. Функция для получения входящих запросов на дружбу
CREATE OR REPLACE FUNCTION get_friend_requests(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    requester_id UUID,
    requester_username TEXT,
    requester_full_name TEXT,
    requester_avatar_url TEXT,
    requester_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    mutual_friends_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        f.id,
        f.user_id as requester_id,
        COALESCE(p.username, p.email) as requester_username,
        p.full_name as requester_full_name,
        p.avatar_url as requester_avatar_url,
        p.email as requester_email,
        f.created_at,
        -- Подсчет взаимных друзей
        (SELECT COUNT(*)
         FROM friendships f1
         JOIN friendships f2 ON f1.friend_id = f2.friend_id
         WHERE f1.user_id = p_user_id 
           AND f2.user_id = f.user_id
           AND f1.status = 'accepted'
           AND f2.status = 'accepted'
        ) as mutual_friends_count
    FROM friendships f
    LEFT JOIN profiles p ON f.user_id = p.id
    WHERE f.friend_id = p_user_id
      AND f.status = 'pending'
    ORDER BY f.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- 13. Функция для получения статистики друзей
CREATE OR REPLACE FUNCTION get_friends_stats(p_user_id UUID)
RETURNS TABLE (
    total_friends BIGINT,
    pending_requests BIGINT,
    sent_requests BIGINT,
    blocked_users BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        -- Общее количество друзей
        (SELECT COUNT(*) FROM friendships WHERE user_id = p_user_id AND status = 'accepted') as total_friends,
        -- Входящие запросы
        (SELECT COUNT(*) FROM friendships WHERE friend_id = p_user_id AND status = 'pending') as pending_requests,
        -- Исходящие запросы
        (SELECT COUNT(*) FROM friendships WHERE user_id = p_user_id AND status = 'pending') as sent_requests,
        -- Заблокированные пользователи
        (SELECT COUNT(*) FROM friendships WHERE user_id = p_user_id AND status = 'blocked') as blocked_users;
END;
$$ LANGUAGE plpgsql;

-- 14. Функция для поиска пользователей
CREATE OR REPLACE FUNCTION search_users(
    p_current_user_id UUID,
    p_search_query TEXT,
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    username TEXT,
    full_name TEXT,
    avatar_url TEXT,
    email TEXT,
    is_friend BOOLEAN,
    friendship_status VARCHAR(20),
    mutual_friends_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.username, p.email) as username,
        p.full_name,
        p.avatar_url,
        p.email,
        -- Проверяем, является ли пользователь другом
        EXISTS(
            SELECT 1 FROM friendships 
            WHERE user_id = p_current_user_id 
              AND friend_id = p.id 
              AND status = 'accepted'
        ) as is_friend,
        -- Статус дружбы
        COALESCE(
            (SELECT status FROM friendships 
             WHERE user_id = p_current_user_id AND friend_id = p.id),
            'none'
        ) as friendship_status,
        -- Подсчет взаимных друзей
        (SELECT COUNT(*)
         FROM friendships f1
         JOIN friendships f2 ON f1.friend_id = f2.friend_id
         WHERE f1.user_id = p_current_user_id 
           AND f2.user_id = p.id
           AND f1.status = 'accepted'
           AND f2.status = 'accepted'
        ) as mutual_friends_count
    FROM profiles p
    WHERE p.id != p_current_user_id
      AND (
          LOWER(p.username) LIKE LOWER('%' || p_search_query || '%')
          OR LOWER(p.full_name) LIKE LOWER('%' || p_search_query || '%')
          OR LOWER(p.email) LIKE LOWER('%' || p_search_query || '%')
      )
      -- Исключаем заблокированных пользователей
      AND NOT EXISTS(
          SELECT 1 FROM friendships 
          WHERE user_id = p_current_user_id 
            AND friend_id = p.id 
            AND status = 'blocked'
      )
    ORDER BY 
        -- Сначала друзья, потом остальные
        CASE WHEN EXISTS(
            SELECT 1 FROM friendships 
            WHERE user_id = p_current_user_id 
              AND friend_id = p.id 
              AND status = 'accepted'
        ) THEN 0 ELSE 1 END,
        mutual_friends_count DESC,
        p.username
    LIMIT p_limit
    OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- 15. Функция для получения взаимных друзей
CREATE OR REPLACE FUNCTION get_mutual_friends(
    p_user_id UUID,
    p_other_user_id UUID,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    username TEXT,
    full_name TEXT,
    avatar_url TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.username, p.email) as username,
        p.full_name,
        p.avatar_url
    FROM profiles p
    WHERE p.id IN (
        SELECT f1.friend_id
        FROM friendships f1
        JOIN friendships f2 ON f1.friend_id = f2.friend_id
        WHERE f1.user_id = p_user_id 
          AND f2.user_id = p_other_user_id
          AND f1.status = 'accepted'
          AND f2.status = 'accepted'
    )
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- 16. Настройка RLS (Row Level Security)
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;

-- Политика: пользователи могут видеть свои дружеские связи
CREATE POLICY "Users can view own friendships" ON friendships
    FOR SELECT USING (
        auth.uid() = user_id OR auth.uid() = friend_id
    );

-- Политика: пользователи могут создавать запросы на дружбу
CREATE POLICY "Users can create friend requests" ON friendships
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Политика: пользователи могут обновлять свои дружеские связи
CREATE POLICY "Users can update own friendships" ON friendships
    FOR UPDATE USING (
        auth.uid() = user_id OR auth.uid() = friend_id
    );

-- Политика: пользователи могут удалять свои дружеские связи
CREATE POLICY "Users can delete own friendships" ON friendships
    FOR DELETE USING (
        auth.uid() = user_id OR auth.uid() = friend_id
    );

-- 17. Функция для обновления статуса онлайн в profiles
CREATE OR REPLACE FUNCTION update_user_online_status(
    p_user_id UUID,
    p_is_online BOOLEAN
)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE profiles
    SET 
        is_online = p_is_online,
        last_seen = CASE WHEN p_is_online = FALSE THEN NOW() ELSE last_seen END
    WHERE id = p_user_id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 18. Добавление колонок для онлайн статуса в profiles (если их нет)
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 19. Создание индекса для онлайн статуса
CREATE INDEX IF NOT EXISTS idx_profiles_is_online ON profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen ON profiles(last_seen DESC);

-- 20. Функция для получения рекомендаций друзей
CREATE OR REPLACE FUNCTION get_friend_suggestions(
    p_user_id UUID,
    p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    username TEXT,
    full_name TEXT,
    avatar_url TEXT,
    mutual_friends_count BIGINT,
    suggestion_reason TEXT
) AS $$
BEGIN
    RETURN QUERY
    -- Пользователи с взаимными друзьями
    SELECT 
        p.id,
        COALESCE(p.username, p.email) as username,
        p.full_name,
        p.avatar_url,
        (SELECT COUNT(*)
         FROM friendships f1
         JOIN friendships f2 ON f1.friend_id = f2.friend_id
         WHERE f1.user_id = p_user_id 
           AND f2.user_id = p.id
           AND f1.status = 'accepted'
           AND f2.status = 'accepted'
        ) as mutual_friends_count,
        'mutual_friends' as suggestion_reason
    FROM profiles p
    WHERE p.id != p_user_id
      -- Не является другом
      AND NOT EXISTS(
          SELECT 1 FROM friendships 
          WHERE ((user_id = p_user_id AND friend_id = p.id) 
                OR (user_id = p.id AND friend_id = p_user_id))
            AND status IN ('accepted', 'pending', 'blocked')
      )
      -- Имеет взаимных друзей
      AND EXISTS(
          SELECT 1
          FROM friendships f1
          JOIN friendships f2 ON f1.friend_id = f2.friend_id
          WHERE f1.user_id = p_user_id 
            AND f2.user_id = p.id
            AND f1.status = 'accepted'
            AND f2.status = 'accepted'
      )
    ORDER BY mutual_friends_count DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Комментарии к таблицам
COMMENT ON TABLE friendships IS 'Таблица для хранения дружеских связей между пользователями';

COMMENT ON COLUMN friendships.status IS 'Статус дружбы: pending, accepted, blocked, declined';
COMMENT ON COLUMN friendships.user_id IS 'ID пользователя, который отправил запрос';
COMMENT ON COLUMN friendships.friend_id IS 'ID пользователя, которому отправлен запрос';

-- =============================================
-- КОНЕЦ ФАЙЛА
-- ============================================= 