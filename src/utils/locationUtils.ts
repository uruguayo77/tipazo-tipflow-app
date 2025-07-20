import * as turf from '@turf/turf';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Incident {
  id: string;
  coordinates: Coordinates;
  type: string;
  description: string;
  timestamp: Date;
  created_at?: string;
}

// Временные ограничения для разных типов инцидентов (в часах)
export const INCIDENT_DURATION_LIMITS = {
  'theft': 24,           // Кража - 24 часа
  'assault': 24,         // Нападение - 24 часа  
  'vandalism': 24,       // Вандализм - 24 часа
  'traffic_accident': 4, // ДТП - 4 часа
  'suspicious_activity': 7, // Подозрительная активность - 7 часов
  'suspicious': 7,       // Подозрительная активность (альтернативное название) - 7 часов
  'other': 3,            // Прочее - 3 часа
  'drug_activity': 12,   // Наркотическая активность - 12 часов
  'domestic_violence': 24, // Домашнее насилие - 24 часа
  'fire': 6,             // Пожар - 6 часов
  'medical_emergency': 2 // Медицинская экстренная ситуация - 2 часа
} as const;

// Кэш для результатов проверки истечения (оптимизация производительности)
const expirationCache = new Map<string, { expired: boolean; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 секунд

/**
 * Очистка устаревшего кэша
 */
const clearExpiredCache = () => {
  const now = Date.now();
  for (const [key, value] of expirationCache.entries()) {
    if (now - value.timestamp > CACHE_DURATION) {
      expirationCache.delete(key);
    }
  }
};

/**
 * Проверяет, истек ли срок действия инцидента (с кэшированием для оптимизации)
 */
export const isIncidentExpired = (incident: Incident): boolean => {
  // Создаем уникальный ключ для кэша
  const createdAtStr = incident.created_at || incident.timestamp.toISOString();
  const cacheKey = `${incident.id}-${createdAtStr}-${incident.type}`;
  const now = Date.now();
  
  // Проверяем кэш
  const cached = expirationCache.get(cacheKey);
  if (cached && (now - cached.timestamp < CACHE_DURATION)) {
    return cached.expired;
  }
  
  // Очищаем устаревший кэш периодически
  if (expirationCache.size > 100) {
    clearExpiredCache();
  }
  
  // Вычисляем результат
  const durationLimit = INCIDENT_DURATION_LIMITS[incident.type as keyof typeof INCIDENT_DURATION_LIMITS] || 24;
  const createdAt = incident.created_at ? new Date(incident.created_at) : incident.timestamp;
  const hoursSinceCreation = (now - createdAt.getTime()) / (1000 * 60 * 60);
  const expired = hoursSinceCreation >= durationLimit;
  
  // Сохраняем в кэш
  expirationCache.set(cacheKey, { expired, timestamp: now });
  
  return expired;
};

/**
 * Фильтрует инциденты, убирая истекшие (оптимизированная версия для больших массивов)
 */
export const filterActiveIncidents = (incidents: Incident[]): Incident[] => {
  // Если массив большой, используем batch-обработку
  if (incidents.length > 50) {
    const activeIncidents: Incident[] = [];
    const batchSize = 25;
    
    for (let i = 0; i < incidents.length; i += batchSize) {
      const batch = incidents.slice(i, i + batchSize);
      const activeBatch = batch.filter(incident => !isIncidentExpired(incident));
      activeIncidents.push(...activeBatch);
    }
    
    return activeIncidents;
  }
  
  // Для небольших массивов используем обычную фильтрацию
  return incidents.filter(incident => !isIncidentExpired(incident));
};

/**
 * Получает оставшееся время до истечения инцидента в часах
 */
export const getRemainingTime = (incident: Incident): number => {
  const durationLimit = INCIDENT_DURATION_LIMITS[incident.type as keyof typeof INCIDENT_DURATION_LIMITS] || 24;
  const createdAt = incident.created_at ? new Date(incident.created_at) : incident.timestamp;
  const now = new Date();
  const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
  
  return Math.max(0, durationLimit - hoursSinceCreation);
};

/**
 * Форматирует оставшееся время в читаемый формат
 */
export const formatRemainingTime = (hours: number, t: (key: string) => string): string => {
  if (hours <= 0) return t('expired');
  
  if (hours < 1) {
    const minutes = Math.round(hours * 60);
    return `${minutes}${t('minutesShort')}`;
  } else if (hours < 24) {
    return `${Math.round(hours)}${t('hoursShort')}`;
  } else {
    const days = Math.floor(hours / 24);
    const remainingHours = Math.round(hours % 24);
    return remainingHours > 0 ? `${days}${t('daysShort')} ${remainingHours}${t('hoursShort')}` : `${days}${t('daysShort')}`;
  }
};

/**
 * Получает цвет индикатора времени в зависимости от оставшегося времени
 */
export const getTimeIndicatorColor = (remainingHours: number, totalDuration: number): string => {
  const percentage = remainingHours / totalDuration;
  
  if (percentage > 0.5) return 'text-green-500';
  if (percentage > 0.25) return 'text-yellow-500';
  return 'text-red-500';
};

/**
 * Calculate distance between two coordinates in meters
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const point1 = turf.point([lon1, lat1]);
  const point2 = turf.point([lon2, lat2]);
  return turf.distance(point1, point2, { units: 'meters' });
};

/**
 * Check if an incident is within the user's alert radius
 */
export const isIncidentWithinRadius = (
  userLocation: Coordinates,
  incidentLocation: Coordinates,
  radiusInMeters: number
): boolean => {
  const userPoint = turf.point([userLocation.longitude, userLocation.latitude]);
  const incidentPoint = turf.point([incidentLocation.longitude, incidentLocation.latitude]);
  
  const distance = turf.distance(userPoint, incidentPoint, { units: 'meters' });
  
  return distance <= radiusInMeters;
};

/**
 * Get all incidents within user's alert radius
 */
export const getIncidentsWithinRadius = (
  userLocation: Coordinates,
  incidents: Incident[],
  radiusInMeters: number
): Incident[] => {
  return incidents.filter(incident =>
    isIncidentWithinRadius(userLocation, incident.coordinates, radiusInMeters)
  );
};

/**
 * Check if user should receive notification for an incident
 */
export const shouldNotifyUser = (
  userLocation: Coordinates,
  incidentLocation: Coordinates,
  userSettings: {
    alertRadius: number;
    nearbyIncidents: boolean;
    emergencySituations: boolean;
  },
  incidentType: string
): boolean => {
  // Check if notifications are enabled
  if (!userSettings.nearbyIncidents && !userSettings.emergencySituations) {
    return false;
  }

  // Check if it's an emergency and emergency notifications are enabled
  const isEmergency = ['assault', 'emergency', 'dangerous'].includes(incidentType.toLowerCase());
  if (isEmergency && !userSettings.emergencySituations) {
    return false;
  }

  // Check if it's a regular incident and nearby notifications are enabled
  if (!isEmergency && !userSettings.nearbyIncidents) {
    return false;
  }

  // Check if incident is within radius
  return isIncidentWithinRadius(userLocation, incidentLocation, userSettings.alertRadius);
};

/**
 * Форматирует время в формате AM/PM
 */
export const formatTimeAMPM = (date: Date): string => {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

/**
 * Форматирует дату и время в формате AM/PM
 */
export const formatDateTimeAMPM = (date: Date): string => {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

/**
 * Форматирует только дату
 */
export const formatDateOnly = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};
