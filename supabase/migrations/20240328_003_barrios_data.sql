-- Import GeoJSON data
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
INSERT INTO barrios (name, area, perimeter, hectares, geometry)
SELECT 
  'Barrio ' || ROW_NUMBER() OVER () as name,
  (feature->'properties'->>'AREA')::numeric as area,
  (feature->'properties'->>'PERIMETER')::numeric as perimeter,
  (feature->'properties'->>'HECTARES')::numeric as hectares,
  ST_SetSRID(ST_GeomFromGeoJSON(feature->'geometry'::text), 4326) as geometry
FROM geojson_data; 