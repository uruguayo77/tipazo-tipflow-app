-- Исправляем проблему с неправильным полем incident_id в report_confirmations
-- Эта миграция исправляет конфликт между incident_confirmations и report_confirmations

-- Сначала убеждаемся, что все триггеры, связанные с несуществующей таблицей incident_confirmations, удалены
DROP TRIGGER IF EXISTS trigger_incident_confirmed ON incident_confirmations;

-- Проверяем, что триггеры для report_confirmations работают правильно
-- Удаляем старые триггеры, если они есть
DROP TRIGGER IF EXISTS trigger_update_report_confirmations_count ON report_confirmations;

-- Пересоздаем функцию обновления счетчиков подтверждений
CREATE OR REPLACE FUNCTION update_report_confirmations_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Увеличиваем счетчик подтверждений
        UPDATE public.community_reports 
        SET confirmations = (
            SELECT COUNT(*) FROM public.report_confirmations
            WHERE report_confirmations.report_id = NEW.report_id
        )
        WHERE id = NEW.report_id;
        
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Уменьшаем счетчик подтверждений
        UPDATE public.community_reports 
        SET confirmations = (
            SELECT COUNT(*) FROM public.report_confirmations
            WHERE report_confirmations.report_id = OLD.report_id
        )
        WHERE id = OLD.report_id;
        
        RETURN OLD;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Создаем триггер для автоматического обновления счетчиков
CREATE TRIGGER trigger_update_report_confirmations_count
    AFTER INSERT OR DELETE ON public.report_confirmations
    FOR EACH ROW EXECUTE FUNCTION update_report_confirmations_count();

-- Аналогично для report_rejections
DROP TRIGGER IF EXISTS trigger_update_report_rejections_count ON report_rejections;

CREATE OR REPLACE FUNCTION update_report_rejections_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Увеличиваем счетчик отклонений
        UPDATE public.community_reports 
        SET rejections = (
            SELECT COUNT(*) FROM public.report_rejections
            WHERE report_rejections.report_id = NEW.report_id
        )
        WHERE id = NEW.report_id;
        
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        -- Уменьшаем счетчик отклонений
        UPDATE public.community_reports 
        SET rejections = (
            SELECT COUNT(*) FROM public.report_rejections
            WHERE report_rejections.report_id = OLD.report_id
        )
        WHERE id = OLD.report_id;
        
        RETURN OLD;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Создаем триггер для автоматического обновления счетчиков отклонений
CREATE TRIGGER trigger_update_report_rejections_count
    AFTER INSERT OR DELETE ON public.report_rejections
    FOR EACH ROW EXECUTE FUNCTION update_report_rejections_count();

-- Убеждаемся, что все счетчики актуальны
UPDATE public.community_reports 
SET confirmations = (
    SELECT COUNT(*) FROM public.report_confirmations
    WHERE report_confirmations.report_id = community_reports.id
);

UPDATE public.community_reports 
SET rejections = (
    SELECT COUNT(*) FROM public.report_rejections
    WHERE report_rejections.report_id = community_reports.id
); 