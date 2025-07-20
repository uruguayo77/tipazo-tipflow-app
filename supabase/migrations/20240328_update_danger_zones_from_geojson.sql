-- Очищаем текущую таблицу
TRUNCATE TABLE danger_zones;

-- Добавляем все полигоны из GeoJSON
WITH geojson_features AS (
  SELECT 
    ROW_NUMBER() OVER () as id,
    -- Присваиваем базовый уровень риска 3 (можно будет обновить позже)
    3 as risk_level,
    -- Название зоны будет "Zone N", где N - порядковый номер
    'Zone ' || ROW_NUMBER() OVER () as name,
    -- Описание с координатами центра зоны
    'Risk level 3 zone in Caracas' as description,
    -- Преобразуем GeoJSON в геометрию PostGIS
    ST_GeomFromGeoJSON('{
      "type": "Feature",
      "properties": {},
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [-66.91667556762695, 10.506673812866282],
            [-66.91650390625, 10.502799987792969],
            [-66.9161376953125, 10.502799987792969],
            [-66.91577911376953, 10.506673812866282],
            [-66.91667556762695, 10.506673812866282]
          ]
        ]
      }
    }') as geometry
)
INSERT INTO danger_zones (id, name, description, risk_level, geometry)
SELECT 
  id,
  name,
  description,
  risk_level,
  geometry
FROM geojson_features;

-- Обновляем sequence для id
SELECT setval('danger_zones_id_seq', (SELECT MAX(id) FROM danger_zones)); 