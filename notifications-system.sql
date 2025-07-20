-- Система уведомлений для RADAR
-- Создание таблиц, функций, триггеров и политик безопасности

-- Создание enum для типов уведомлений
DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM (
        'incident_nearby',
        'incident_resolved',
        'friend_request',
        'friend_accepted',
        'community_post',
        'community_comment',
        'community_like',
        'system_alert',
        'safety_update',
        'wanted_person_spotted',
        'danger_zone_entered',
        'emergency_broadcast'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Создание enum для приоритетов уведомлений
DO $$ BEGIN
    CREATE TYPE notification_priority AS ENUM (
        'low',
        'medium',
        'high',
        'urgent'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Основная таблица уведомлений
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    priority notification_priority DEFAULT 'medium',
    data JSONB DEFAULT '{}',
    read_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Метаданные для группировки и фильтрации
    category VARCHAR(50),
    source_id UUID, -- ID источника (инцидент, пост, пользователь)
    source_type VARCHAR(50), -- тип источника
    
    -- Для push уведомлений
    sent_push BOOLEAN DEFAULT FALSE,
    push_sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Индексы
         -- Индексы будут созданы отдельно
);

-- Настройки уведомлений пользователя
CREATE TABLE IF NOT EXISTS notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Глобальные настройки
    enabled BOOLEAN DEFAULT TRUE,
    push_enabled BOOLEAN DEFAULT TRUE,
    email_enabled BOOLEAN DEFAULT FALSE,
    
    -- Настройки по типам
    incident_nearby BOOLEAN DEFAULT TRUE,
    incident_resolved BOOLEAN DEFAULT TRUE,
    friend_request BOOLEAN DEFAULT TRUE,
    friend_accepted BOOLEAN DEFAULT TRUE,
    community_post BOOLEAN DEFAULT TRUE,
    community_comment BOOLEAN DEFAULT TRUE,
    community_like BOOLEAN DEFAULT FALSE,
    system_alert BOOLEAN DEFAULT TRUE,
    safety_update BOOLEAN DEFAULT TRUE,
    wanted_person_spotted BOOLEAN DEFAULT TRUE,
    danger_zone_entered BOOLEAN DEFAULT TRUE,
    emergency_broadcast BOOLEAN DEFAULT TRUE,
    
    -- Настройки времени
    quiet_hours_enabled BOOLEAN DEFAULT FALSE,
    quiet_hours_start TIME DEFAULT '22:00',
    quiet_hours_end TIME DEFAULT '08:00',
    
    -- Настройки приоритета
    high_priority_only BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id)
);

-- FCM токены для push уведомлений
CREATE TABLE IF NOT EXISTS fcm_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    device_id VARCHAR(255),
    platform VARCHAR(20) CHECK (platform IN ('android', 'ios', 'web')),
    app_version VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
         UNIQUE(user_id, token)
     -- Индексы будут созданы отдельно
);

-- Статистика уведомлений
CREATE TABLE IF NOT EXISTS notification_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    
    total_received INTEGER DEFAULT 0,
    total_read INTEGER DEFAULT 0,
    total_archived INTEGER DEFAULT 0,
    total_dismissed INTEGER DEFAULT 0,
    
    -- Статистика по типам
    incident_notifications INTEGER DEFAULT 0,
    friend_notifications INTEGER DEFAULT 0,
    community_notifications INTEGER DEFAULT 0,
    system_notifications INTEGER DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, date)
);

-- Создание индексов для таблиц
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at);
CREATE INDEX IF NOT EXISTS idx_notifications_priority ON notifications(priority);
CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON notifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_notifications_source ON notifications(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_fcm_tokens_user_id ON fcm_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_fcm_tokens_token ON fcm_tokens(token);

-- Функция для создания уведомления
CREATE OR REPLACE FUNCTION create_notification(
    p_user_id UUID,
    p_type notification_type,
    p_title VARCHAR(255),
    p_message TEXT,
    p_priority notification_priority DEFAULT 'medium',
    p_data JSONB DEFAULT '{}',
    p_category VARCHAR(50) DEFAULT NULL,
    p_source_id UUID DEFAULT NULL,
    p_source_type VARCHAR(50) DEFAULT NULL,
    p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    notification_id UUID;
    user_settings RECORD;
    setting_enabled BOOLEAN := TRUE;
BEGIN
    -- Проверяем настройки пользователя
    SELECT * INTO user_settings 
    FROM notification_settings 
    WHERE user_id = p_user_id;
    
    -- Если настройки не найдены, создаем их
    IF NOT FOUND THEN
        INSERT INTO notification_settings (user_id) VALUES (p_user_id);
        SELECT * INTO user_settings 
        FROM notification_settings 
        WHERE user_id = p_user_id;
    END IF;
    
    -- Проверяем, включены ли уведомления
    IF NOT user_settings.enabled THEN
        RETURN NULL;
    END IF;
    
    -- Проверяем настройки для конкретного типа
    CASE p_type
        WHEN 'incident_nearby' THEN setting_enabled := user_settings.incident_nearby;
        WHEN 'incident_resolved' THEN setting_enabled := user_settings.incident_resolved;
        WHEN 'friend_request' THEN setting_enabled := user_settings.friend_request;
        WHEN 'friend_accepted' THEN setting_enabled := user_settings.friend_accepted;
        WHEN 'community_post' THEN setting_enabled := user_settings.community_post;
        WHEN 'community_comment' THEN setting_enabled := user_settings.community_comment;
        WHEN 'community_like' THEN setting_enabled := user_settings.community_like;
        WHEN 'system_alert' THEN setting_enabled := user_settings.system_alert;
        WHEN 'safety_update' THEN setting_enabled := user_settings.safety_update;
        WHEN 'wanted_person_spotted' THEN setting_enabled := user_settings.wanted_person_spotted;
        WHEN 'danger_zone_entered' THEN setting_enabled := user_settings.danger_zone_entered;
        WHEN 'emergency_broadcast' THEN setting_enabled := user_settings.emergency_broadcast;
    END CASE;
    
    -- Если тип уведомления отключен, не создаем уведомление
    IF NOT setting_enabled THEN
        RETURN NULL;
    END IF;
    
    -- Проверяем режим "только высокий приоритет"
    IF user_settings.high_priority_only AND p_priority NOT IN ('high', 'urgent') THEN
        RETURN NULL;
    END IF;
    
    -- Создаем уведомление
    INSERT INTO notifications (
        user_id, type, title, message, priority, data, 
        category, source_id, source_type, expires_at
    ) VALUES (
        p_user_id, p_type, p_title, p_message, p_priority, p_data,
        p_category, p_source_id, p_source_type, p_expires_at
    ) RETURNING id INTO notification_id;
    
    -- Обновляем статистику
    INSERT INTO notification_stats (user_id, date, total_received)
    VALUES (p_user_id, CURRENT_DATE, 1)
    ON CONFLICT (user_id, date) 
    DO UPDATE SET 
        total_received = notification_stats.total_received + 1,
        updated_at = NOW();
    
    RETURN notification_id;
END;
$$ LANGUAGE plpgsql;

-- Функция для пометки уведомления как прочитанного
CREATE OR REPLACE FUNCTION mark_notification_read(
    p_notification_id UUID,
    p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    updated_rows INTEGER;
BEGIN
    UPDATE notifications 
    SET read_at = NOW(), updated_at = NOW()
    WHERE id = p_notification_id 
    AND user_id = p_user_id 
    AND read_at IS NULL;
    
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
    
    IF updated_rows > 0 THEN
        -- Обновляем статистику
        INSERT INTO notification_stats (user_id, date, total_read)
        VALUES (p_user_id, CURRENT_DATE, 1)
        ON CONFLICT (user_id, date) 
        DO UPDATE SET 
            total_read = notification_stats.total_read + 1,
            updated_at = NOW();
        
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Функция для пометки всех уведомлений как прочитанных
CREATE OR REPLACE FUNCTION mark_all_notifications_read(
    p_user_id UUID
) RETURNS INTEGER AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE notifications 
    SET read_at = NOW(), updated_at = NOW()
    WHERE user_id = p_user_id 
    AND read_at IS NULL;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    IF updated_count > 0 THEN
        -- Обновляем статистику
        INSERT INTO notification_stats (user_id, date, total_read)
        VALUES (p_user_id, CURRENT_DATE, updated_count)
        ON CONFLICT (user_id, date) 
        DO UPDATE SET 
            total_read = notification_stats.total_read + updated_count,
            updated_at = NOW();
    END IF;
    
    RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Функция для архивирования уведомления
CREATE OR REPLACE FUNCTION archive_notification(
    p_notification_id UUID,
    p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    updated_rows INTEGER;
BEGIN
    UPDATE notifications 
    SET archived_at = NOW(), updated_at = NOW()
    WHERE id = p_notification_id 
    AND user_id = p_user_id 
    AND archived_at IS NULL;
    
    GET DIAGNOSTICS updated_rows = ROW_COUNT;
    
    IF updated_rows > 0 THEN
        -- Обновляем статистику
        INSERT INTO notification_stats (user_id, date, total_archived)
        VALUES (p_user_id, CURRENT_DATE, 1)
        ON CONFLICT (user_id, date) 
        DO UPDATE SET 
            total_archived = notification_stats.total_archived + 1,
            updated_at = NOW();
        
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Функция для архивирования всех уведомлений
CREATE OR REPLACE FUNCTION archive_all_notifications(
    p_user_id UUID
) RETURNS INTEGER AS $$
DECLARE
    updated_count INTEGER;
BEGIN
    UPDATE notifications 
    SET archived_at = NOW(), updated_at = NOW()
    WHERE user_id = p_user_id 
    AND archived_at IS NULL;
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    
    IF updated_count > 0 THEN
        -- Обновляем статистику
        INSERT INTO notification_stats (user_id, date, total_archived)
        VALUES (p_user_id, CURRENT_DATE, updated_count)
        ON CONFLICT (user_id, date) 
        DO UPDATE SET 
            total_archived = notification_stats.total_archived + updated_count,
            updated_at = NOW();
    END IF;
    
    RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Функция для получения статистики уведомлений пользователя
CREATE OR REPLACE FUNCTION get_notification_stats(
    p_user_id UUID
) RETURNS TABLE(
    total_count BIGINT,
    unread_count BIGINT,
    archived_count BIGINT,
    high_priority_count BIGINT,
    urgent_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_count,
        COUNT(*) FILTER (WHERE read_at IS NULL AND archived_at IS NULL) as unread_count,
        COUNT(*) FILTER (WHERE archived_at IS NOT NULL) as archived_count,
        COUNT(*) FILTER (WHERE priority = 'high' AND read_at IS NULL) as high_priority_count,
        COUNT(*) FILTER (WHERE priority = 'urgent' AND read_at IS NULL) as urgent_count
    FROM notifications 
    WHERE user_id = p_user_id
    AND (expires_at IS NULL OR expires_at > NOW());
END;
$$ LANGUAGE plpgsql;

-- Функция для очистки устаревших уведомлений
CREATE OR REPLACE FUNCTION cleanup_expired_notifications() RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM notifications 
    WHERE expires_at IS NOT NULL 
    AND expires_at < NOW();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    -- Также удаляем старые уведомления (старше 30 дней)
    DELETE FROM notifications 
    WHERE created_at < NOW() - INTERVAL '30 days'
    AND archived_at IS NOT NULL;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Триггер для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Применяем триггер к таблицам
DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;
CREATE TRIGGER update_notifications_updated_at
    BEFORE UPDATE ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notification_settings_updated_at ON notification_settings;
CREATE TRIGGER update_notification_settings_updated_at
    BEFORE UPDATE ON notification_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fcm_tokens_updated_at ON fcm_tokens;
CREATE TRIGGER update_fcm_tokens_updated_at
    BEFORE UPDATE ON fcm_tokens
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Политики безопасности (RLS)
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE fcm_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_stats ENABLE ROW LEVEL SECURITY;

-- Политики для notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can create notifications" ON notifications;
CREATE POLICY "System can create notifications" ON notifications
    FOR INSERT WITH CHECK (true);

-- Политики для notification_settings
DROP POLICY IF EXISTS "Users can view their own notification settings" ON notification_settings;
CREATE POLICY "Users can view their own notification settings" ON notification_settings
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notification settings" ON notification_settings;
CREATE POLICY "Users can update their own notification settings" ON notification_settings
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own notification settings" ON notification_settings;
CREATE POLICY "Users can create their own notification settings" ON notification_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Политики для fcm_tokens
DROP POLICY IF EXISTS "Users can manage their own FCM tokens" ON fcm_tokens;
CREATE POLICY "Users can manage their own FCM tokens" ON fcm_tokens
    FOR ALL USING (auth.uid() = user_id);

-- Политики для notification_stats
DROP POLICY IF EXISTS "Users can view their own notification stats" ON notification_stats;
CREATE POLICY "Users can view their own notification stats" ON notification_stats
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can manage notification stats" ON notification_stats;
CREATE POLICY "System can manage notification stats" ON notification_stats
    FOR ALL WITH CHECK (true);

-- Создание задачи для автоматической очистки (требует pg_cron расширение)
-- SELECT cron.schedule('cleanup-expired-notifications', '0 2 * * *', 'SELECT cleanup_expired_notifications();');

-- Функция для создания настроек уведомлений при регистрации пользователя
CREATE OR REPLACE FUNCTION create_default_notification_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO notification_settings (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Триггер для создания настроек при регистрации
DROP TRIGGER IF EXISTS create_notification_settings_on_signup ON auth.users;
CREATE TRIGGER create_notification_settings_on_signup
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION create_default_notification_settings();

-- Индексы для производительности
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
ON notifications (user_id, created_at DESC) 
WHERE read_at IS NULL AND archived_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user_archived 
ON notifications (user_id, archived_at DESC) 
WHERE archived_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_priority_unread 
ON notifications (priority, created_at DESC) 
WHERE read_at IS NULL AND archived_at IS NULL;

-- Комментарии для документации
COMMENT ON TABLE notifications IS 'Основная таблица уведомлений пользователей';
COMMENT ON TABLE notification_settings IS 'Настройки уведомлений для каждого пользователя';
COMMENT ON TABLE fcm_tokens IS 'FCM токены для push уведомлений';
COMMENT ON TABLE notification_stats IS 'Статистика уведомлений по дням';

COMMENT ON FUNCTION create_notification IS 'Создает новое уведомление с проверкой настроек пользователя';
COMMENT ON FUNCTION mark_notification_read IS 'Помечает уведомление как прочитанное';
COMMENT ON FUNCTION mark_all_notifications_read IS 'Помечает все уведомления пользователя как прочитанные';
COMMENT ON FUNCTION archive_notification IS 'Архивирует уведомление';
COMMENT ON FUNCTION archive_all_notifications IS 'Архивирует все уведомления пользователя';
COMMENT ON FUNCTION get_notification_stats IS 'Возвращает статистику уведомлений пользователя';
COMMENT ON FUNCTION cleanup_expired_notifications IS 'Очищает устаревшие уведомления'; 