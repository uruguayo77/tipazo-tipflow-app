-- Очищаем таблицу перед импортом
TRUNCATE TABLE barrios;

-- Импортируем данные из GeoJSON
WITH geojson_data AS (
  SELECT jsonb_array_elements(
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
    ]'::jsonb
  ) as feature
)
INSERT INTO barrios (
    barrio,
    area,
    perimeter,
    hectares,
    geometry
)
SELECT 
    feature->>'properties'->>'BARRIO',
    (feature->'properties'->>'AREA')::numeric,
    (feature->'properties'->>'PERIMETER')::numeric,
    (feature->'properties'->>'HECTARES')::numeric,
    ST_GeomFromGeoJSON(feature->>'geometry')
FROM geojson_data;

-- Обновляем имена районов
UPDATE barrios
SET name = 'Barrio ' || id
WHERE name IS NULL; 