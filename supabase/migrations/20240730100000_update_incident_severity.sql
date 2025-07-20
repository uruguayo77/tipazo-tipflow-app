-- Обновляем severity для существующих инцидентов типа assault на high
UPDATE public.incidents
SET severity = 'high'
WHERE incident_type IN ('assault', 'kidnapping', 'sexual_assault', 
                       'domestic_violence', 'medical_emergency', 
                       'fire', 'arson', 'illegal_weapons');

-- Обновляем severity для существующих инцидентов среднего уровня
UPDATE public.incidents
SET severity = 'medium'
WHERE incident_type IN ('theft', 'traffic_accident', 'vandalism', 
                       'drug_activity', 'vehicle_theft', 'burglary', 
                       'hit_and_run', 'missing_person');

-- Все остальные инциденты получают low severity
UPDATE public.incidents
SET severity = 'low'
WHERE severity = 'medium' 
AND incident_type NOT IN (
  'assault', 'kidnapping', 'sexual_assault', 
  'domestic_violence', 'medical_emergency', 
  'fire', 'arson', 'illegal_weapons',
  'theft', 'traffic_accident', 'vandalism', 
  'drug_activity', 'vehicle_theft', 'burglary', 
  'hit_and_run', 'missing_person'
); 