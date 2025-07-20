-- =================================================================
-- Создание системы исторических маркеров инцидентов
-- Безопасная миграция - создает новую функциональность без изменения существующей
-- =================================================================

-- Шаг 1: Создание таблицы для исторических данных
CREATE TABLE IF NOT EXISTS public.historical_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_incident_id UUID NOT NULL,
    incident_type TEXT NOT NULL,
    title TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    expired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Индекс для быстрого поиска по дате истечения (для очистки)
CREATE INDEX IF NOT EXISTS idx_historical_incidents_expired_at ON public.historical_incidents(expired_at);

-- Индекс для поиска по геолокации
CREATE INDEX IF NOT EXISTS idx_historical_incidents_location ON public.historical_incidents(latitude, longitude);

-- Политики безопасности (RLS)
ALTER TABLE public.historical_incidents ENABLE ROW LEVEL SECURITY;

-- Разрешаем аутентифицированным пользователям читать все исторические данные
CREATE POLICY "Allow authenticated users to read historical incidents"
ON public.historical_incidents
FOR SELECT
TO authenticated
USING (true);

-- Шаг 2: Создание функции архивации и удаления
CREATE OR REPLACE FUNCTION archive_and_delete_incident(incident_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Проверяем, существует ли инцидент
    IF NOT EXISTS (SELECT 1 FROM public.incidents WHERE id = incident_id) THEN
        RAISE EXCEPTION 'Incident with id % does not exist', incident_id;
    END IF;

    -- Вставляем данные в архивную таблицу
    INSERT INTO public.historical_incidents (original_incident_id, incident_type, title, latitude, longitude, expired_at)
    SELECT id, incident_type, title, latitude, longitude, now()
    FROM public.incidents
    WHERE id = incident_id;

    -- Удаляем из основной таблицы
    DELETE FROM public.incidents
    WHERE id = incident_id;
    
    -- Логируем успешную архивацию
    RAISE NOTICE 'Incident % successfully archived and deleted', incident_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Шаг 3: Функция для автоматической очистки старых записей (старше 90 дней)
CREATE OR REPLACE FUNCTION delete_old_historical_incidents()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.historical_incidents
    WHERE expired_at < now() - INTERVAL '90 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RAISE NOTICE 'Deleted % old historical incidents', deleted_count;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Шаг 4: Функция для получения исторических маркеров в определенной области
CREATE OR REPLACE FUNCTION get_historical_incidents_in_bounds(
    min_lat DOUBLE PRECISION,
    max_lat DOUBLE PRECISION,
    min_lng DOUBLE PRECISION,
    max_lng DOUBLE PRECISION
)
RETURNS TABLE (
    id UUID,
    incident_type TEXT,
    title TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    expired_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        h.id,
        h.incident_type,
        h.title,
        h.latitude,
        h.longitude,
        h.expired_at
    FROM public.historical_incidents h
    WHERE h.latitude BETWEEN min_lat AND max_lat
      AND h.longitude BETWEEN min_lng AND max_lng
    ORDER BY h.expired_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Шаг 5: Создание политики для функций (разрешаем выполнение аутентифицированным пользователям)
GRANT EXECUTE ON FUNCTION archive_and_delete_incident(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_old_historical_incidents() TO authenticated;
GRANT EXECUTE ON FUNCTION get_historical_incidents_in_bounds(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION) TO authenticated; 