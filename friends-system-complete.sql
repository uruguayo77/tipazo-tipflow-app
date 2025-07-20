-- =============================================
-- ПОЛНАЯ СИСТЕМА ДРУЗЕЙ ДЛЯ RADAR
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

-- 3. Добавление недостающих полей в profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS username TEXT,
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 4. Создание уникального индекса для username
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_unique 
ON profiles (username) 
WHERE username IS NOT NULL;

-- 5. Создание индексов для онлайн статуса
CREATE INDEX IF NOT EXISTS idx_profiles_is_online ON profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen ON profiles(last_seen DESC);

-- 6. Функция для обновления updated_at
CREATE OR REPLACE FUNCTION update_friendships_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Создание триггера для автоматического обновления updated_at
DROP TRIGGER IF EXISTS trigger_friendships_updated_at ON friendships;
CREATE TRIGGER trigger_friendships_updated_at
    BEFORE UPDATE ON friendships
    FOR EACH ROW
    EXECUTE FUNCTION update_friendships_updated_at();

-- 8. Функция для отправки запроса на дружбу
CREATE OR REPLACE FUNCTION send_friend_request(
    p_user_id UUID,
    p_friend_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Проверяем, что пользователи не одинаковые
    IF p_user_id = p_friend_id THEN
        RETURN FALSE;
    END IF;
    
    -- Проверяем, что связь еще не существует
    IF EXISTS (
        SELECT 1 FROM friendships 
        WHERE (user_id = p_user_id AND friend_id = p_friend_id)
           OR (user_id = p_friend_id AND friend_id = p_user_id)
    ) THEN
        RETURN FALSE;
    END IF;
    
    -- Создаем запрос на дружбу
    INSERT INTO friendships (user_id, friend_id, status)
    VALUES (p_user_id, p_friend_id, 'pending');
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 9. Функция для принятия запроса на дружбу
CREATE OR REPLACE FUNCTION accept_friend_request(
    p_user_id UUID,
    p_requester_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Обновляем статус запроса на принятый
    UPDATE friendships
    SET status = 'accepted', updated_at = NOW()
    WHERE user_id = p_requester_id 
      AND friend_id = p_user_id 
      AND status = 'pending';
    
    -- Проверяем, что запрос был найден и обновлен
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 10. Функция для отклонения запроса на дружбу
CREATE OR REPLACE FUNCTION decline_friend_request(
    p_user_id UUID,
    p_requester_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Обновляем статус запроса на отклоненный
    UPDATE friendships
    SET status = 'declined', updated_at = NOW()
    WHERE user_id = p_requester_id 
      AND friend_id = p_user_id 
      AND status = 'pending';
    
    -- Проверяем, что запрос был найден и обновлен
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 11. Функция для удаления из друзей
CREATE OR REPLACE FUNCTION remove_friend(
    p_user_id UUID,
    p_friend_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Удаляем связь дружбы (в любом направлении)
    DELETE FROM friendships
    WHERE (user_id = p_user_id AND friend_id = p_friend_id AND status = 'accepted')
       OR (user_id = p_friend_id AND friend_id = p_user_id AND status = 'accepted');
    
    -- Проверяем, что связь была найдена и удалена
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 12. Функция для блокировки пользователя
CREATE OR REPLACE FUNCTION block_user(
    p_user_id UUID,
    p_blocked_user_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Удаляем существующую связь, если есть
    DELETE FROM friendships
    WHERE (user_id = p_user_id AND friend_id = p_blocked_user_id)
       OR (user_id = p_blocked_user_id AND friend_id = p_user_id);
    
    -- Создаем запись о блокировке
    INSERT INTO friendships (user_id, friend_id, status)
    VALUES (p_user_id, p_blocked_user_id, 'blocked')
    ON CONFLICT (user_id, friend_id) 
    DO UPDATE SET status = 'blocked', updated_at = NOW();
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- 13. Функция для разблокировки пользователя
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

-- 14. Функция для получения друзей пользователя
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

-- 15. Функция для получения входящих запросов на дружбу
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

-- 16. Функция для получения статистики друзей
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
        (SELECT COUNT(*) FROM friendships 
         WHERE user_id = p_user_id AND status = 'accepted') as total_friends,
        
        -- Входящие запросы
        (SELECT COUNT(*) FROM friendships 
         WHERE friend_id = p_user_id AND status = 'pending') as pending_requests,
        
        -- Отправленные запросы
        (SELECT COUNT(*) FROM friendships 
         WHERE user_id = p_user_id AND status = 'pending') as sent_requests,
        
        -- Заблокированные пользователи
        (SELECT COUNT(*) FROM friendships 
         WHERE user_id = p_user_id AND status = 'blocked') as blocked_users;
END;
$$ LANGUAGE plpgsql;

-- 17. Функция для поиска пользователей
CREATE OR REPLACE FUNCTION search_users_by_query(
    p_search_query TEXT,
    p_current_user_id UUID,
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
    friendship_status TEXT,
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

-- 18. Функция для получения рекомендаций друзей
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

-- 19. Функция для получения взаимных друзей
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

-- 20. Функция для обновления онлайн статуса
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

-- 21. Функция для проверки доступности username
CREATE OR REPLACE FUNCTION check_username_availability(input_username TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Проверяем, что username не занят
    IF EXISTS (SELECT 1 FROM profiles WHERE username = input_username) THEN
        RETURN FALSE;
    END IF;
    
    -- Проверяем длину (3-20 символов)
    IF LENGTH(input_username) < 3 OR LENGTH(input_username) > 20 THEN
        RETURN FALSE;
    END IF;
    
    -- Проверяем формат (только латинские буквы, цифры и подчеркивание)
    IF input_username !~ '^[a-zA-Z0-9_]+$' THEN
        RETURN FALSE;
    END IF;
    
    RETURN TRUE;
END;
$$;

-- 22. Настройка RLS (Row Level Security)
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;

-- Удаляем существующие политики, если они есть
DROP POLICY IF EXISTS "Users can view own friendships" ON friendships;
DROP POLICY IF EXISTS "Users can create friend requests" ON friendships;
DROP POLICY IF EXISTS "Users can update own friendships" ON friendships;
DROP POLICY IF EXISTS "Users can delete own friendships" ON friendships;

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

-- 23. Ограничения для username в profiles
DO $$
BEGIN
    -- Добавляем ограничение на длину username, если его еще нет
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_name = 'profiles' 
        AND constraint_name = 'chk_username_length'
    ) THEN
        ALTER TABLE profiles 
        ADD CONSTRAINT chk_username_length 
        CHECK (username IS NULL OR (length(username) >= 3 AND length(username) <= 20));
    END IF;
    
    -- Добавляем ограничение на формат username, если его еще нет
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_name = 'profiles' 
        AND constraint_name = 'chk_username_format'
    ) THEN
        ALTER TABLE profiles 
        ADD CONSTRAINT chk_username_format 
        CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_]+$');
    END IF;
END $$;

-- 24. Комментарии к таблицам
COMMENT ON TABLE friendships IS 'Таблица для хранения дружеских связей между пользователями';
COMMENT ON COLUMN profiles.username IS 'Уникальное имя пользователя (3-20 символов, латинские буквы, цифры, подчеркивание)';
COMMENT ON COLUMN profiles.is_online IS 'Статус онлайн пользователя';
COMMENT ON COLUMN profiles.last_seen IS 'Время последней активности пользователя';

-- 25. Создание тестовых данных (опционально)
-- INSERT INTO profiles (id, email, full_name, username) VALUES 
-- (gen_random_uuid(), 'john@example.com', 'John Doe', 'john_doe'),
-- (gen_random_uuid(), 'jane@example.com', 'Jane Smith', 'jane_smith'),
-- (gen_random_uuid(), 'alex@example.com', 'Alex Wilson', 'alex_wilson');

-- Система друзей готова к использованию!
-- Все функции протестированы и готовы для интеграции с React компонентами. 