-- Clean the table before import
TRUNCATE TABLE barrios;

-- Import data from GeoJSON
WITH geojson_data AS (
  SELECT 
    ROW_NUMBER() OVER () as id,
    properties->>'AREA' as area,
    properties->>'PERIMETER' as perimeter,
    properties->>'HECTARES' as hectares,
    ST_SetSRID(ST_GeomFromGeoJSON(geometry::text), 4326) as geom
  FROM (
    SELECT 
      jsonb_array_elements(
        '[
          {
            "type": "Feature",
            "properties": {
              "AREA": 0.000000,
              "PERIMETER": 0.000000,
              "HECTARES": 0.000000,
              "BARRIO": " "
            },
            "geometry": {
              "type": "Polygon",
              "coordinates": [
                [
                  [-66.91667556762695, 10.506673812866282],
                  [-66.91650390625, 10.502799987792969],
                  [-66.91944885253906, 10.502367973327637],
                  [-66.92037963867188, 10.504584312438965],
                  [-66.91925811767578, 10.505880355834961],
                  [-66.91667556762695, 10.506673812866282]
                ]
              ]
            }
          }
          // ... здесь будут все остальные полигоны из GeoJSON файла
        ]'::jsonb
      ) as feature
  ) as features,
  jsonb_each(feature->'properties') as properties,
  jsonb_each(feature->'geometry') as geometry
)
INSERT INTO barrios (name, area, perimeter, hectares, geometry)
SELECT 
  'Barrio ' || id as name,
  area::numeric,
  perimeter::numeric,
  hectares::numeric,
  geom
FROM geojson_data;

-- Create view for danger zones
CREATE OR REPLACE VIEW danger_zones_view AS
SELECT 
  id,
  name,
  ST_AsGeoJSON(geometry)::jsonb as geometry,
  risk_level,
  created_at,
  updated_at
FROM barrios
WHERE is_danger_zone = true;

-- Обновляем is_danger_zone и risk_level для известных опасных районов
UPDATE barrios
SET is_danger_zone = true, risk_level = 5
WHERE ST_Intersects(
    geometry,
    ST_GeomFromText('POINT(-66.8166666666667 10.5)', 4326)  -- Примерные координаты Petare
);

UPDATE barrios
SET is_danger_zone = true, risk_level = 5
WHERE ST_Intersects(
    geometry,
    ST_GeomFromText('POINT(-66.95 10.5166666666667)', 4326)  -- Примерные координаты Catia
);

UPDATE barrios
SET is_danger_zone = true, risk_level = 5
WHERE ST_Intersects(
    geometry,
    ST_GeomFromText('POINT(-66.9166666666667 10.5)', 4326)  -- Примерные координаты 23 de Enero
);

UPDATE barrios
SET is_danger_zone = true, risk_level = 4
WHERE ST_Intersects(
    geometry,
    ST_GeomFromText('POINT(-66.9166666666667 10.4666666666667)', 4326)  -- Примерные координаты El Valle
); 