-- Создаем расширение PostGIS, если еще не создано
CREATE EXTENSION IF NOT EXISTS postgis;

-- Создаем таблицу для хранения районов
CREATE TABLE IF NOT EXISTS barrios (
    id SERIAL PRIMARY KEY,
    name TEXT,
    barrio TEXT,
    area NUMERIC,
    perimeter NUMERIC,
    hectares NUMERIC,
    geometry geometry(Polygon, 4326),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Создаем индекс для геометрии
CREATE INDEX IF NOT EXISTS barrios_geometry_idx ON barrios USING GIST (geometry);

-- Создаем функцию для автоматического обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Создаем триггер для автоматического обновления updated_at
CREATE TRIGGER update_barrios_updated_at
    BEFORE UPDATE ON barrios
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Добавляем RLS политики
ALTER TABLE barrios ENABLE ROW LEVEL SECURITY;

-- Политика на чтение - разрешаем всем
CREATE POLICY "Allow read access for all users" ON barrios
    FOR SELECT
    USING (true);

-- Политика на изменение - только для администраторов
CREATE POLICY "Allow full access for admin users" ON barrios
    FOR ALL
    USING (auth.role() = 'authenticated' AND auth.jwt() ->> 'email' IN (SELECT unnest(current_setting('app.admin_emails')::text[])));

-- Создаем RPC функцию для получения всех районов
CREATE OR REPLACE FUNCTION get_all_barrios()
RETURNS TABLE (
    id INTEGER,
    name TEXT,
    barrio TEXT,
    area NUMERIC,
    perimeter NUMERIC,
    hectares NUMERIC,
    geometry JSONB
) SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.barrio,
        b.area,
        b.perimeter,
        b.hectares,
        ST_AsGeoJSON(b.geometry)::jsonb as geometry
    FROM barrios b;
END;
$$ LANGUAGE plpgsql; 