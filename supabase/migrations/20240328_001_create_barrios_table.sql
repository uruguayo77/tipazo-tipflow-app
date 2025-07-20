-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create barrios table
CREATE TABLE IF NOT EXISTS barrios (
    id SERIAL PRIMARY KEY,
    name TEXT,
    area NUMERIC,
    perimeter NUMERIC,
    hectares NUMERIC,
    geometry geometry(Polygon, 4326),
    is_danger_zone BOOLEAN DEFAULT false,
    risk_level INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create spatial index
CREATE INDEX IF NOT EXISTS barrios_geometry_idx ON barrios USING GIST (geometry);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
CREATE TRIGGER update_barrios_updated_at
    BEFORE UPDATE ON barrios
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE barrios ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Enable read access for all users" ON barrios
    FOR SELECT
    USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON barrios
    FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only" ON barrios
    FOR UPDATE
    USING (auth.role() = 'authenticated');

-- Create function to get all barrios
CREATE OR REPLACE FUNCTION get_all_barrios()
RETURNS TABLE (
    id INTEGER,
    name TEXT,
    area NUMERIC,
    perimeter NUMERIC,
    hectares NUMERIC,
    geometry JSONB,
    is_danger_zone BOOLEAN,
    risk_level INTEGER,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        b.id,
        b.name,
        b.area,
        b.perimeter,
        b.hectares,
        ST_AsGeoJSON(b.geometry)::jsonb as geometry,
        b.is_danger_zone,
        b.risk_level,
        b.created_at,
        b.updated_at
    FROM barrios b;
END;
$$; 