// Функция определения уровня серьезности на основе типа инцидента
export const getSeverityForType = (type: string): 'low' | 'medium' | 'high' => {
  const highSeverityTypes = ['assault', 'kidnapping', 'sexual_assault', 
                            'domestic_violence', 'medical_emergency', 
                            'fire', 'arson', 'illegal_weapons'];
  
  const mediumSeverityTypes = ['theft', 'traffic_accident', 'vandalism', 
                              'drug_activity', 'vehicle_theft', 'burglary', 
                              'hit_and_run', 'missing_person'];
  
  if (highSeverityTypes.includes(type)) return 'high';
  if (mediumSeverityTypes.includes(type)) return 'medium';
  return 'low';
}; 