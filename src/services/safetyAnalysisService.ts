import * as turf from '@turf/turf';
import { SafetyZone, SmartNotification, UserSafetyProfile } from '@/types/notifications';

export class SafetyAnalysisService {
  private static instance: SafetyAnalysisService;
  private safetyZones: SafetyZone[] = [];
  private userProfile: UserSafetyProfile | null = null;

  static getInstance(): SafetyAnalysisService {
    if (!SafetyAnalysisService.instance) {
      SafetyAnalysisService.instance = new SafetyAnalysisService();
    }
    return SafetyAnalysisService.instance;
  }

  // Загрузка данных о зонах безопасности
  loadSafetyZones(): void {
    // Здесь будут данные из ИИ анализа
    this.safetyZones = [
      {
        id: 'caracas_center',
        name: 'Centro de Caracas',
        coordinates: [
          [-66.9170, 10.5060],
          [-66.9100, 10.5060],
          [-66.9100, 10.4900],
          [-66.9170, 10.4900],
          [-66.9170, 10.5060]
        ],
        riskLevel: 'high',
        timeBasedRisks: {
          '0': 'critical', '1': 'critical', '2': 'critical', '3': 'critical',
          '4': 'critical', '5': 'high', '6': 'medium', '7': 'medium',
          '8': 'low', '9': 'low', '10': 'low', '11': 'low',
          '12': 'medium', '13': 'medium', '14': 'medium', '15': 'medium',
          '16': 'medium', '17': 'high', '18': 'high', '19': 'high',
          '20': 'high', '21': 'critical', '22': 'critical', '23': 'critical'
        },
        incidentHistory: [
          { type: 'theft', count: 45, timeRange: 'last_week', severity: 'high' },
          { type: 'assault', count: 12, timeRange: 'last_week', severity: 'medium' }
        ],
        aiAnalysis: {
          recommendation: 'Избегайте этой зоны после 17:00. Высокая активность преступности в вечернее время.',
          confidence: 0.87,
          lastUpdated: new Date()
        }
      },
      {
        id: 'plaza_venezuela',
        name: 'Plaza Venezuela',
        coordinates: [
          [-66.9036, 10.4850],
          [-66.8990, 10.4850],
          [-66.8990, 10.4780],
          [-66.9036, 10.4780],
          [-66.9036, 10.4850]
        ],
        riskLevel: 'medium',
        timeBasedRisks: {
          '0': 'high', '1': 'high', '2': 'high', '3': 'high',
          '4': 'medium', '5': 'medium', '6': 'low', '7': 'low',
          '8': 'low', '9': 'low', '10': 'low', '11': 'low',
          '12': 'low', '13': 'low', '14': 'medium', '15': 'medium',
          '16': 'medium', '17': 'medium', '18': 'medium', '19': 'high',
          '20': 'high', '21': 'high', '22': 'high', '23': 'high'
        },
        incidentHistory: [
          { type: 'theft', count: 23, timeRange: 'last_week', severity: 'medium' },
          { type: 'suspicious', count: 34, timeRange: 'last_week', severity: 'low' }
        ],
        aiAnalysis: {
          recommendation: 'Умеренный риск. Будьте осторожны после 19:00.',
          confidence: 0.72,
          lastUpdated: new Date()
        }
      }
    ];
  }

  // Анализ текущего местоположения пользователя
  analyzeUserLocation(lat: number, lng: number): SmartNotification[] {
    const notifications: SmartNotification[] = [];
    const userPoint = turf.point([lng, lat]);
    const currentHour = new Date().getHours();

    this.safetyZones.forEach(zone => {
      const zonePolygon = turf.polygon([zone.coordinates]);
      const isInside = turf.booleanPointInPolygon(userPoint, zonePolygon);

      if (isInside) {
        const currentRisk = zone.timeBasedRisks[currentHour.toString()];
        
        if (currentRisk === 'high' || currentRisk === 'critical') {
          notifications.push({
            id: `zone_${zone.id}`,
            type: 'zone_entry',
            title: currentRisk === 'critical' ? '⚠️ ATENCIÓN! Zona Peligrosa' : '⚡ Riesgo Elevado',
            message: `Te encuentras en la zona "${zone.name}". ${zone.aiAnalysis.recommendation}`,
            priority: currentRisk === 'critical' ? 'urgent' : 'high',
            location: { lat, lng, address: zone.name },
            timestamp: new Date(),
            actionRequired: true,
            suggestedActions: [
              'Dirígete a un lugar seguro',
              'Evita usar el teléfono en la calle',
              'Mantente especialmente atento al entorno',
              'Considera llamar un taxi'
            ],
            aiConfidence: zone.aiAnalysis.confidence
          });
        }

        // Анализ времени
        if (currentHour >= 20 || currentHour <= 5) {
          notifications.push({
            id: `time_${zone.id}_${Date.now()}`,
            type: 'time_risk',
            title: '🌙 Horario Nocturno',
            message: `Durante la noche en la zona "${zone.name}" el riesgo de incidentes aumenta en un 65%`,
            priority: 'medium',
            location: { lat, lng, address: zone.name },
            timestamp: new Date(),
            suggestedActions: [
              'De ser posible, abandona la zona',
              'Desplázate en compañía',
              'Utiliza calles iluminadas'
            ],
            aiConfidence: 0.78
          });
        }
      }
    });

    return notifications;
  }

  // Предиктивный анализ ИИ
  generateAIPrediction(lat: number, lng: number): SmartNotification[] {
    const predictions: SmartNotification[] = [];
    const currentHour = new Date().getHours();
    const dayOfWeek = new Date().getDay();

    // Симуляция ИИ предсказаний
    const riskFactors = {
      timeRisk: currentHour >= 18 || currentHour <= 6 ? 0.7 : 0.3,
      weekendRisk: dayOfWeek === 5 || dayOfWeek === 6 ? 0.6 : 0.4,
      locationRisk: this.calculateLocationRisk(lat, lng),
      weatherRisk: this.getWeatherRisk(),
      crowdDensity: this.getCrowdDensity(lat, lng)
    };

    const overallRisk = Object.values(riskFactors).reduce((a, b) => a + b, 0) / Object.keys(riskFactors).length;

    if (overallRisk > 0.6) {
      predictions.push({
        id: `ai_prediction`,
        type: 'ai_prediction',
        title: '🤖 Predicción IA',
        message: `El algoritmo predice un riesgo elevado de incidentes en las próximas 2 horas (probabilidad ${Math.round(overallRisk * 100)}%)`,
        priority: overallRisk > 0.8 ? 'urgent' : 'high',
        location: { lat, lng, address: 'Ubicación actual' },
        timestamp: new Date(),
        actionRequired: overallRisk > 0.7,
        suggestedActions: [
          'Considera una ruta alternativa',
          'Informa a tus familiares sobre tu ubicación',
          'Mantente especialmente alerta'
        ],
        aiConfidence: overallRisk
      });
    }

    return predictions;
  }

  private calculateLocationRisk(lat: number, lng: number): number {
    // Простая логика расчета риска на основе координат
    return Math.random() * 0.8; // Замените на реальную логику
  }

  private getWeatherRisk(): number {
    // Анализ погодных условий
    return Math.random() * 0.4;
  }

  private getCrowdDensity(lat: number, lng: number): number {
    // Анализ плотности людей
    return Math.random() * 0.6;
  }

  // Анализ близости к недавним инцидентам
  checkNearbyIncidents(lat: number, lng: number, radiusMeters: number = 500): SmartNotification[] {
    const notifications: SmartNotification[] = [];
    
    // Симуляция недавних инцидентов
    const recentIncidents = [
      { lat: lat + 0.002, lng: lng + 0.001, type: 'theft', time: 'hace 2 horas' },
      { lat: lat - 0.001, lng: lng + 0.002, type: 'suspicious', time: 'hace 45 minutos' }
    ];

    recentIncidents.forEach(incident => {
      const distance = turf.distance(
        turf.point([lng, lat]),
        turf.point([incident.lng, incident.lat]),
        { units: 'meters' }
      );

      if (distance <= radiusMeters) {
        notifications.push({
          id: `incident_${incident.type}`,
          type: 'incident_nearby',
          title: '📍 Incidente Reciente Cercano',
          message: `${incident.type === 'theft' ? 'Robo' : 'Actividad sospechosa'} registrado a ${Math.round(distance)}m de ti (${incident.time})`,
          priority: incident.type === 'theft' ? 'high' : 'medium',
          location: { lat, lng, address: 'Cerca de ti' },
          timestamp: new Date(),
          suggestedActions: [
            'Mantente alerta',
            'Evita esta área',
            'Reporta si observas algo sospechoso'
          ]
        });
      }
    });

    return notifications;
  }
}
