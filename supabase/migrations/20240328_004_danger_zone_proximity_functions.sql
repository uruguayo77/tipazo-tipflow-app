-- Создание функций для мониторинга опасных зон
-- Функция для проверки близости точки к конкретному району

CREATE OR REPLACE FUNCTION check_point_proximity_to_barrio(
    user_lat DOUBLE PRECISION,
    user_lng DOUBLE PRECISION,
    barrio_id INTEGER,
    proximity_threshold INTEGER DEFAULT 100
)
RETURNS TABLE (
    is_near BOOLEAN,
    distance DOUBLE PRECISION,
    is_inside BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_point GEOMETRY;
    barrio_geom GEOMETRY;
    calculated_distance DOUBLE PRECISION;
    point_inside BOOLEAN;
BEGIN
    -- Создаем точку пользователя
    user_point := ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326);
    
    -- Получаем геометрию района
    SELECT geometry INTO barrio_geom 
    FROM barrios 
    WHERE id = barrio_id AND is_danger_zone = true;
    
    -- Если район не найден, возвращаем безопасные значения
    IF barrio_geom IS NULL THEN
        RETURN QUERY SELECT false, 999999.0, false;
        RETURN;
    END IF;
    
    -- Проверяем, находится ли точка внутри района
    point_inside := ST_Within(user_point, barrio_geom);
    
    -- Рассчитываем расстояние до ближайшей границы района
    IF point_inside THEN
        calculated_distance := 0.0;
    ELSE
        -- Расстояние в метрах до ближайшей границы
        calculated_distance := ST_Distance(
            ST_Transform(user_point, 3857),  -- Проекция в метры
            ST_Transform(barrio_geom, 3857)
        );
    END IF;
    
    -- Возвращаем результат
    RETURN QUERY SELECT 
        (calculated_distance <= proximity_threshold) AS is_near,
        calculated_distance AS distance,
        point_inside AS is_inside;
END;
$$;

-- Функция для получения всех опасных зон в радиусе
CREATE OR REPLACE FUNCTION get_nearby_danger_zones(
    user_lat DOUBLE PRECISION,
    user_lng DOUBLE PRECISION,
    search_radius INTEGER DEFAULT 1000
)
RETURNS TABLE (
    barrio_id INTEGER,
    barrio_name TEXT,
    risk_level INTEGER,
    distance DOUBLE PRECISION,
    is_inside BOOLEAN,
    geometry JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_point GEOMETRY;
BEGIN
    -- Создаем точку пользователя
    user_point := ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326);
    
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.risk_level,
        CASE 
            WHEN ST_Within(user_point, b.geometry) THEN 0.0
            ELSE ST_Distance(
                ST_Transform(user_point, 3857),
                ST_Transform(b.geometry, 3857)
            )
        END as distance,
        ST_Within(user_point, b.geometry) as is_inside,
        ST_AsGeoJSON(b.geometry)::jsonb as geometry
    FROM barrios b
    WHERE 
        b.is_danger_zone = true 
        AND ST_DWithin(
            ST_Transform(user_point, 3857),
            ST_Transform(b.geometry, 3857),
            search_radius
        )
    ORDER BY distance ASC;
END;
$$;

-- Функция для обновления risk_level на основе последних инцидентов
CREATE OR REPLACE FUNCTION update_danger_zone_risk_levels()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Обновляем risk_level на основе количества инцидентов за последние 30 дней
    UPDATE barrios 
    SET risk_level = LEAST(5, GREATEST(1, 
        1 + (
            SELECT COALESCE(COUNT(*), 0) / 5  -- Каждые 5 инцидентов = +1 уровень
            FROM incidents i
            WHERE 
                ST_Within(
                    ST_SetSRID(ST_MakePoint(i.longitude, i.latitude), 4326),
                    barrios.geometry
                )
                AND i.created_at > NOW() - INTERVAL '30 days'
                AND i.status IN ('active', 'confirmed')
        )
    ))
    WHERE is_danger_zone = true;
    
    -- Логируем обновление
    INSERT INTO barrios_risk_update_log (updated_at, zones_updated)
    SELECT NOW(), COUNT(*)
    FROM barrios 
    WHERE is_danger_zone = true;
    
    RAISE NOTICE 'Обновлены уровни риска для опасных зон';
END;
$$;

-- Таблица для логирования обновлений уровня риска
CREATE TABLE IF NOT EXISTS barrios_risk_update_log (
    id SERIAL PRIMARY KEY,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    zones_updated INTEGER
);

-- Функция для геозабора (geofencing) - проверка пересечения границ
CREATE OR REPLACE FUNCTION check_geofence_crossing(
    old_lat DOUBLE PRECISION,
    old_lng DOUBLE PRECISION,
    new_lat DOUBLE PRECISION,
    new_lng DOUBLE PRECISION
)
RETURNS TABLE (
    barrio_id INTEGER,
    barrio_name TEXT,
    risk_level INTEGER,
    crossing_type TEXT  -- 'entered' или 'exited'
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    old_point GEOMETRY;
    new_point GEOMETRY;
BEGIN
    -- Создаем точки
    old_point := ST_SetSRID(ST_MakePoint(old_lng, old_lat), 4326);
    new_point := ST_SetSRID(ST_MakePoint(new_lng, new_lat), 4326);
    
    -- Ищем зоны, в которые вошли
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.risk_level,
        'entered'::TEXT as crossing_type
    FROM barrios b
    WHERE 
        b.is_danger_zone = true
        AND NOT ST_Within(old_point, b.geometry)  -- не был внутри
        AND ST_Within(new_point, b.geometry);     -- стал внутри
    
    -- Ищем зоны, из которых вышли
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.risk_level,
        'exited'::TEXT as crossing_type
    FROM barrios b
    WHERE 
        b.is_danger_zone = true
        AND ST_Within(old_point, b.geometry)      -- был внутри
        AND NOT ST_Within(new_point, b.geometry); -- не стал внутри
END;
$$;

-- Индексы для оптимизации производительности
CREATE INDEX IF NOT EXISTS barrios_danger_zone_idx ON barrios (is_danger_zone) WHERE is_danger_zone = true;
CREATE INDEX IF NOT EXISTS barrios_risk_level_idx ON barrios (risk_level) WHERE is_danger_zone = true;

-- Комментарии к функциям
COMMENT ON FUNCTION check_point_proximity_to_barrio IS 'Проверяет близость точки к конкретному опасному району';
COMMENT ON FUNCTION get_nearby_danger_zones IS 'Возвращает все опасные зоны в заданном радиусе от точки';
COMMENT ON FUNCTION update_danger_zone_risk_levels IS 'Обновляет уровни риска опасных зон на основе статистики инцидентов';
COMMENT ON FUNCTION check_geofence_crossing IS 'Определяет пересечение границ опасных зон при движении'; 