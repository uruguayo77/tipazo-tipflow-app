-- Добавление недостающей функции check_and_award_badges и триггера для инцидентов

-- Функция для проверки и присвоения бейджей
CREATE OR REPLACE FUNCTION check_and_award_badges(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
    user_reports_count INTEGER;
    user_confirmations_count INTEGER;
    user_photos_count INTEGER;
    badge_record RECORD;
BEGIN
    -- Получаем статистику пользователя
    SELECT COUNT(*) INTO user_reports_count 
    FROM incidents WHERE user_id = p_user_id;
    
    SELECT COUNT(*) INTO user_confirmations_count 
    FROM incident_confirmations WHERE user_id = p_user_id;
    
    -- Подсчитываем фотографии
    SELECT COALESCE(SUM(
        CASE 
            WHEN image_url IS NOT NULL THEN 1 
            ELSE 0 
        END
    ), 0) INTO user_photos_count
    FROM incidents WHERE user_id = p_user_id;
    
    -- Проверяем каждый автоматический бейдж
    FOR badge_record IN 
        SELECT * FROM badges WHERE auto_award = true
    LOOP
        -- Проверяем условие для каждого бейджа
        IF (badge_record.condition_type = 'reports_count' AND user_reports_count >= badge_record.condition_value) OR
           (badge_record.condition_type = 'confirmations_count' AND user_confirmations_count >= badge_record.condition_value) OR
           (badge_record.condition_type = 'photos_count' AND user_photos_count >= badge_record.condition_value) THEN
            
            -- Присваиваем бейдж если его еще нет
            INSERT INTO user_badges (user_id, badge_id, reason)
            VALUES (p_user_id, badge_record.id, 'Automatically awarded')
            ON CONFLICT (user_id, badge_id) DO NOTHING;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Триггерная функция для автоматического начисления XP и проверки бейджей при создании инцидента
CREATE OR REPLACE FUNCTION handle_incident_created()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем XP за создание репорта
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

-- Создаем триггер на таблицу incidents
DROP TRIGGER IF EXISTS trigger_incident_created ON incidents;
CREATE TRIGGER trigger_incident_created
    AFTER INSERT ON incidents
    FOR EACH ROW
    EXECUTE FUNCTION handle_incident_created();

-- Функция для начисления XP за подтверждение инцидента
CREATE OR REPLACE FUNCTION handle_incident_confirmed()
RETURNS TRIGGER AS $$
BEGIN
    -- Начисляем XP за подтверждение
    PERFORM add_user_xp(NEW.user_id, 10, 'report_confirmed', NEW.incident_id, 'Confirmed incident report');
    
    -- Проверяем и присваиваем бейджи
    PERFORM check_and_award_badges(NEW.user_id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Создаем триггер на таблицу incident_confirmations
DROP TRIGGER IF EXISTS trigger_incident_confirmed ON incident_confirmations;
CREATE TRIGGER trigger_incident_confirmed
    AFTER INSERT ON incident_confirmations
    FOR EACH ROW
    EXECUTE FUNCTION handle_incident_confirmed(); 