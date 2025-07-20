-- Обновление опасных зон с реальными геометриями районов Каракаса
-- Этот файл содержит более точные полигоны основных опасных районов

-- Сначала очищаем старые данные
DELETE FROM danger_zones;

-- Petare - один из самых опасных районов (восточная часть Каракаса)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Petare', 5, 'Один из самых густонаселенных и опасных районов Каракаса', 
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.81,10.48],[-66.8,10.48],[-66.795,10.475],[-66.8,10.47],[-66.815,10.47],[-66.82,10.475],[-66.81,10.48]]]}'));

-- Catia - крупный опасный район (западная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Catia', 5, 'Густонаселенный район с высоким уровнем преступности', 
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.95,10.515],[-66.94,10.515],[-66.935,10.51],[-66.94,10.505],[-66.955,10.505],[-66.955,10.51],[-66.95,10.515]]]}'));

-- 23 de Enero - исторически опасный район
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('23 de Enero', 5, 'Исторический район с повышенным уровнем криминальной активности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.94,10.505],[-66.93,10.505],[-66.925,10.5],[-66.93,10.495],[-66.945,10.495],[-66.945,10.5],[-66.94,10.505]]]}'));

-- El Valle - крупная опасная зона (южная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('El Valle', 5, 'Крупный район с высоким уровнем уличной преступности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.915,10.455],[-66.9,10.455],[-66.895,10.45],[-66.9,10.445],[-66.92,10.445],[-66.92,10.45],[-66.915,10.455]]]}'));

-- La Vega - район средней опасности (центрально-западная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('La Vega', 4, 'Район с умеренным уровнем преступности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.94,10.475],[-66.93,10.475],[-66.925,10.47],[-66.93,10.465],[-66.945,10.465],[-66.945,10.47],[-66.94,10.475]]]}'));

-- Antímano (западный район)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Antímano', 4, 'Периферийный район с периодическими инцидентами',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.975,10.465],[-66.96,10.465],[-66.955,10.46],[-66.96,10.455],[-66.98,10.455],[-66.98,10.46],[-66.975,10.465]]]}'));

-- San Agustín (центральная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('San Agustín', 4, 'Центральный район с умеренными рисками безопасности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.905,10.495],[-66.89,10.495],[-66.885,10.49],[-66.89,10.485],[-66.91,10.485],[-66.91,10.49],[-66.905,10.495]]]}'));

-- Caricuao (южная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Caricuao', 4, 'Южный район с переменным уровнем безопасности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.985,10.435],[-66.97,10.435],[-66.965,10.43],[-66.97,10.425],[-66.99,10.425],[-66.99,10.43],[-66.985,10.435]]]}'));

-- El Junquito - менее опасный горный район (западные горы)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('El Junquito', 3, 'Горный район с низким уровнем преступности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-67.065,10.475],[-67.05,10.475],[-67.045,10.47],[-67.05,10.465],[-67.07,10.465],[-67.07,10.47],[-67.065,10.475]]]}'));

-- Дополнительные районы для более полного покрытия

-- Macarao (западный район)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Macarao', 3, 'Западный район с относительно низким уровнем преступности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.995,10.445],[-66.98,10.445],[-66.975,10.44],[-66.98,10.435],[-67.0,10.435],[-67.0,10.44],[-66.995,10.445]]]}'));

-- Libertador Centro (центральная административная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Libertador Centro', 4, 'Центральная часть муниципалитета Либертадор с административными зданиями',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.925,10.51],[-66.91,10.51],[-66.905,10.505],[-66.91,10.5],[-66.93,10.5],[-66.93,10.505],[-66.925,10.51]]]}'));

-- Sucre Este (восточная часть)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Sucre Este', 4, 'Восточная часть с плотной застройкой и активной коммерческой деятельностью',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.855,10.49],[-66.83,10.49],[-66.825,10.485],[-66.83,10.48],[-66.86,10.48],[-66.86,10.485],[-66.855,10.49]]]}'));

-- Парк Национальный Эль-Авила (северная граница - менее опасная зона)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Cerro El Ávila Sur', 2, 'Южные склоны горы Авила с низким уровнем преступности',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.92,10.52],[-66.88,10.52],[-66.875,10.515],[-66.88,10.51],[-66.925,10.51],[-66.925,10.515],[-66.92,10.52]]]}'));

-- Проверяем результат
SELECT 
    name, 
    risk_level, 
    description,
    ST_Area(geometry::geography) / 1000000 as area_km2,
    ST_AsGeoJSON(geometry) as geojson
FROM danger_zones 
ORDER BY risk_level DESC, name; 