-- Исправление системы XP: обновление наград и синхронизация

-- Обновляем функцию расчета уровня с новыми пороговыми значениями
CREATE OR REPLACE FUNCTION calculate_level(xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    IF xp >= 600 THEN RETURN 6;    -- Comandante
    ELSIF xp >= 300 THEN RETURN 5; -- Patrullero
    ELSIF xp >= 150 THEN RETURN 4; -- Vigilante
    ELSIF xp >= 75 THEN RETURN 3;  -- Radar Ciudadano
    ELSIF xp >= 25 THEN RETURN 2;  -- Reportero
    ELSE RETURN 1;                 -- Observador
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Обновляем функцию add_user_xp для работы с правильными таблицами
CREATE OR REPLACE FUNCTION add_user_xp(
    p_user_id UUID,
    p_xp_change INTEGER,
    p_action_type TEXT,
    p_reference_id UUID DEFAULT NULL,
    p_description TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    current_xp INTEGER;
    new_xp INTEGER;
    old_level INTEGER;
    new_level INTEGER;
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
    
    -- Обновляем XP в user_stats (основная таблица для статистики)
    INSERT INTO user_stats (user_id, total_xp, level)
    VALUES (p_user_id, p_xp_change, calculate_level(p_xp_change))
    ON CONFLICT (user_id) DO UPDATE SET
        total_xp = user_stats.total_xp + p_xp_change,
        level = calculate_level(user_stats.total_xp + p_xp_change);
    
    -- Синхронизируем с user_xp (если существует)
    INSERT INTO user_xp (user_id, total_xp, current_level)
    VALUES (p_user_id, p_xp_change, calculate_level(p_xp_change))
    ON CONFLICT (user_id) DO UPDATE SET
        total_xp = user_xp.total_xp + p_xp_change,
        current_level = calculate_level(user_xp.total_xp + p_xp_change),
        updated_at = now();
END;
$$ LANGUAGE plpgsql;

-- Обновляем триггерную функцию для инцидентов с новыми значениями XP
CREATE OR REPLACE FUNCTION handle_incident_created()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем 3 XP за создание репорта (было 50)
    PERFORM add_user_xp(NEW.user_id, 3, 'report_created', NEW.id, 'Created incident report');
    
    -- Дополнительные 2 XP за фото (было 25)
    IF NEW.image_url IS NOT NULL THEN
        PERFORM add_user_xp(NEW.user_id, 2, 'report_with_photo', NEW.id, 'Added photo to report');
    END IF;
    
    -- Проверяем и присваиваем бейджи
    PERFORM check_and_award_badges(NEW.user_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Обновляем триггерную функцию для подтверждений с новыми значениями XP
CREATE OR REPLACE FUNCTION handle_incident_confirmed()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем 2 XP за подтверждение (было 10)
    PERFORM add_user_xp(NEW.user_id, 2, 'report_confirmed', NEW.incident_id, 'Confirmed incident report');
    
    -- Проверяем и присваиваем бейджи
    PERFORM check_and_award_badges(NEW.user_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Пересчитываем уровни для всех существующих пользователей
UPDATE user_stats 
SET level = calculate_level(total_xp)
WHERE total_xp > 0;

UPDATE user_xp 
SET current_level = calculate_level(total_xp)
WHERE total_xp > 0;

-- Создаем функцию для ручного начисления XP (для тестирования)
CREATE OR REPLACE FUNCTION manual_award_xp_for_existing_reports()
RETURNS VOID AS $$
DECLARE
    incident_record RECORD;
BEGIN
    -- Начисляем XP за все существующие инциденты, где XP еще не был начислен
    FOR incident_record IN 
        SELECT i.id, i.user_id, i.image_url, i.created_at
        FROM incidents i
        LEFT JOIN xp_transactions xt ON xt.reference_id = i.id AND xt.action_type = 'report_created'
        WHERE xt.id IS NULL
    LOOP
        -- Начисляем XP за создание репорта
        PERFORM add_user_xp(
            incident_record.user_id, 
            3, 
            'report_created', 
            incident_record.id, 
            'Retroactive XP for existing report'
        );
        
        -- Дополнительный XP за фото
        IF incident_record.image_url IS NOT NULL THEN
            PERFORM add_user_xp(
                incident_record.user_id, 
                2, 
                'report_with_photo', 
                incident_record.id, 
                'Retroactive XP for photo in existing report'
            );
        END IF;
    END LOOP;
    
    -- Начисляем XP за все существующие подтверждения
    FOR incident_record IN 
        SELECT ic.user_id, ic.incident_id, ic.created_at
        FROM incident_confirmations ic
        LEFT JOIN xp_transactions xt ON xt.reference_id = ic.incident_id 
                                    AND xt.action_type = 'report_confirmed'
                                    AND xt.user_id = ic.user_id
        WHERE xt.id IS NULL
    LOOP
        PERFORM add_user_xp(
            incident_record.user_id, 
            2, 
            'report_confirmed', 
            incident_record.incident_id, 
            'Retroactive XP for existing confirmation'
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Запускаем ретроактивное начисление XP
SELECT manual_award_xp_for_existing_reports();

-- Удаляем временную функцию
DROP FUNCTION manual_award_xp_for_existing_reports(); 