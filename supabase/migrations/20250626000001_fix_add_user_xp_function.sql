-- Исправление функции add_user_xp с правильными параметрами

-- Удаляем старые версии функции
DROP FUNCTION IF EXISTS add_user_xp(uuid, text, integer, text);
DROP FUNCTION IF EXISTS add_user_xp(uuid, integer, text, uuid, text);

-- Создаем правильную функцию add_user_xp
CREATE OR REPLACE FUNCTION add_user_xp(
    p_user_id UUID,
    p_xp_change INTEGER,
    p_action_type TEXT,
    p_reference_id UUID DEFAULT NULL,
    p_description TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
    -- Добавляем запись в таблицу xp_transactions
    INSERT INTO xp_transactions (
        user_id,
        xp_change,
        action_type,
        reference_id,
        description
    ) VALUES (
        p_user_id,
        p_xp_change,
        p_action_type,
        p_reference_id,
        p_description
    );
    
    -- Обновляем общий XP пользователя
    INSERT INTO user_stats (user_id, total_xp, level)
    VALUES (p_user_id, p_xp_change, 1)
    ON CONFLICT (user_id) DO UPDATE SET
        total_xp = user_stats.total_xp + p_xp_change,
        level = CASE 
            WHEN (user_stats.total_xp + p_xp_change) >= 1000 THEN 10
            WHEN (user_stats.total_xp + p_xp_change) >= 500 THEN 9
            WHEN (user_stats.total_xp + p_xp_change) >= 250 THEN 8
            WHEN (user_stats.total_xp + p_xp_change) >= 150 THEN 7
            WHEN (user_stats.total_xp + p_xp_change) >= 100 THEN 6
            WHEN (user_stats.total_xp + p_xp_change) >= 75 THEN 5
            WHEN (user_stats.total_xp + p_xp_change) >= 50 THEN 4
            WHEN (user_stats.total_xp + p_xp_change) >= 25 THEN 3
            WHEN (user_stats.total_xp + p_xp_change) >= 10 THEN 2
            ELSE 1
        END;
END;
$$ LANGUAGE plpgsql;

-- Пересоздаем триггерную функцию для инцидентов с правильными параметрами
CREATE OR REPLACE FUNCTION handle_incident_created()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем XP за создание репорта (user_id, xp_change, action_type, reference_id, description)
    PERFORM add_user_xp(NEW.user_id, 50, 'report_created', NEW.id, 'Created incident report');
    
    -- Дополнительные XP за фото
    IF NEW.image_url IS NOT NULL THEN
        PERFORM add_user_xp(NEW.user_id, 25, 'report_with_photo', NEW.id, 'Added photo to report');
    END IF;
    
    -- Проверяем и присваиваем бейджи
    PERFORM check_and_award_badges(NEW.user_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Пересоздаем триггерную функцию для подтверждений с правильными параметрами
CREATE OR REPLACE FUNCTION handle_incident_confirmed()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем XP за подтверждение (user_id, xp_change, action_type, reference_id, description)
    PERFORM add_user_xp(NEW.user_id, 10, 'report_confirmed', NEW.incident_id, 'Confirmed incident report');
    
    -- Проверяем и присваиваем бейджи
    PERFORM check_and_award_badges(NEW.user_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Убеждаемся, что триггеры активны
DROP TRIGGER IF EXISTS trigger_incident_created ON incidents;
CREATE TRIGGER trigger_incident_created
    AFTER INSERT ON incidents
    FOR EACH ROW
    EXECUTE FUNCTION handle_incident_created();

DROP TRIGGER IF EXISTS trigger_incident_confirmed ON incident_confirmations;
CREATE TRIGGER trigger_incident_confirmed
    AFTER INSERT ON incident_confirmations
    FOR EACH ROW
    EXECUTE FUNCTION handle_incident_confirmed(); 