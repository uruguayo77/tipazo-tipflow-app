-- Updating danger zones with realistic polygons for Caracas neighborhoods
DELETE FROM danger_zones;

-- High risk zones (Level 5)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Petare', 5, 'Most densely populated slum in Caracas', 
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.81,10.48],[-66.8,10.48],[-66.795,10.475],[-66.8,10.47],[-66.815,10.47],[-66.82,10.475],[-66.81,10.48]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Catia', 5, 'Large densely populated area with high crime rate', 
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.95,10.515],[-66.94,10.515],[-66.935,10.51],[-66.94,10.505],[-66.955,10.505],[-66.955,10.51],[-66.95,10.515]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('23 de Enero', 5, 'Historic neighborhood with high criminal activity',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.94,10.505],[-66.93,10.505],[-66.925,10.5],[-66.93,10.495],[-66.945,10.495],[-66.945,10.5],[-66.94,10.505]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('El Valle', 5, 'Area with high level of street crime',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.915,10.455],[-66.9,10.455],[-66.895,10.45],[-66.9,10.445],[-66.92,10.445],[-66.92,10.45],[-66.915,10.455]]]}'));

-- Moderate risk zones (Level 4)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('La Vega', 4, 'Area with moderate crime level',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.94,10.475],[-66.93,10.475],[-66.925,10.47],[-66.93,10.465],[-66.945,10.465],[-66.945,10.47],[-66.94,10.475]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Antimano', 4, 'Peripheral area with periodic incidents',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.975,10.465],[-66.96,10.465],[-66.955,10.46],[-66.96,10.455],[-66.98,10.455],[-66.98,10.46],[-66.975,10.465]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('San Agustin', 4, 'Central area with moderate risks',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.905,10.495],[-66.89,10.495],[-66.885,10.49],[-66.89,10.485],[-66.91,10.485],[-66.91,10.49],[-66.905,10.495]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Caricuao', 4, 'Southern area with variable safety levels',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.985,10.435],[-66.97,10.435],[-66.965,10.43],[-66.97,10.425],[-66.99,10.425],[-66.99,10.43],[-66.985,10.435]]]}'));

-- Lower risk zones (Level 3)
INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('El Junquito', 3, 'Mountain area with low crime rate',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-67.065,10.475],[-67.05,10.475],[-67.045,10.47],[-67.05,10.465],[-67.07,10.465],[-67.07,10.47],[-67.065,10.475]]]}'));

INSERT INTO danger_zones (name, risk_level, description, geometry) VALUES 
('Macarao', 3, 'Western area with relatively low crime rate',
ST_GeomFromGeoJSON('{"type":"Polygon","coordinates":[[[-66.995,10.445],[-66.98,10.445],[-66.975,10.44],[-66.98,10.435],[-67.0,10.435],[-67.0,10.44],[-66.995,10.445]]]}')); 