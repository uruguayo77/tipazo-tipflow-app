import { PushNotificationService } from './pushNotificationService';

interface TrafficData {
  congestion: 'low' | 'moderate' | 'heavy' | 'severe';
  coordinates: [number, number][];
  speed?: number;
  distance: number;
}

interface UserMovement {
  currentPosition: { lat: number; lng: number };
  previousPosition?: { lat: number; lng: number };
  speed: number; // км/ч
  heading: number; // градусы (0-360)
  timestamp: number;
}

interface TrafficAlert {
  id: string;
  type: 'traffic_ahead' | 'heavy_congestion' | 'severe_jam';
  severity: 'low' | 'moderate' | 'high';
  distance: number; // метры до пробки
  estimatedDelay: number; // минуты задержки
  congestionLevel: string;
  coordinates: { lat: number; lng: number };
  message: string;
  timestamp: number;
}

export class TrafficAnalysisService {
  private static instance: TrafficAnalysisService;
  private userMovementHistory: UserMovement[] = [];
  private lastTrafficCheck: number = 0;
  private activeAlerts: Map<string, TrafficAlert> = new Map();
  private pushService: PushNotificationService;
  private t: (key: string) => string = (key) => key;

  constructor() {
    this.pushService = PushNotificationService.getInstance();
  }

  static getInstance(): TrafficAnalysisService {
    if (!TrafficAnalysisService.instance) {
      TrafficAnalysisService.instance = new TrafficAnalysisService();
    }
    return TrafficAnalysisService.instance;
  }

  setTranslationFunction(t: (key: string) => string): void {
    this.t = t;
  }

  // Обновляем позицию пользователя и анализируем движение
  updateUserPosition(position: { lat: number; lng: number }): UserMovement | null {
    const now = Date.now();
    const lastMovement = this.userMovementHistory[this.userMovementHistory.length - 1];

    if (lastMovement) {
      const distance = this.calculateDistance(
        lastMovement.currentPosition.lat,
        lastMovement.currentPosition.lng,
        position.lat,
        position.lng
      );

      const timeDiff = (now - lastMovement.timestamp) / 1000; // секунды
      const speed = distance > 0 && timeDiff > 0 ? (distance / timeDiff) * 3.6 : 0; // км/ч

      const heading = this.calculateBearing(
        lastMovement.currentPosition.lat,
        lastMovement.currentPosition.lng,
        position.lat,
        position.lng
      );

      const movement: UserMovement = {
        currentPosition: position,
        previousPosition: lastMovement.currentPosition,
        speed,
        heading,
        timestamp: now
      };

      this.userMovementHistory.push(movement);
      
      // Храним только последние 10 позиций
      if (this.userMovementHistory.length > 10) {
        this.userMovementHistory.shift();
      }

      return movement;
    } else {
      // Первая позиция
      const movement: UserMovement = {
        currentPosition: position,
        speed: 0,
        heading: 0,
        timestamp: now
      };

      this.userMovementHistory.push(movement);
      return movement;
    }
  }

  // Анализируем пробки впереди по маршруту
  async analyzeTrafficAhead(
    map: mapboxgl.Map,
    alertRadius: number
  ): Promise<void> {
    const now = Date.now();
    
    // Проверяем не чаще чем раз в 30 секунд
    if (now - this.lastTrafficCheck < 30000) return;
    this.lastTrafficCheck = now;

    const currentMovement = this.getCurrentMovement();
    if (!currentMovement || currentMovement.speed < 5) return; // Не анализируем если скорость < 5 км/ч

    try {
      const trafficData = await this.getTrafficDataAhead(map, currentMovement, alertRadius);
      const alerts = this.analyzeTrafficData(trafficData, currentMovement, alertRadius);

      // Отправляем новые уведомления
      for (const alert of alerts) {
        if (!this.activeAlerts.has(alert.id)) {
          this.activeAlerts.set(alert.id, alert);
          await this.sendTrafficAlert(alert, currentMovement.currentPosition);
        }
      }

      // Очищаем старые уведомления (старше 10 минут)
      this.cleanupOldAlerts();

    } catch (error) {
      console.error('Ошибка анализа пробок:', error);
    }
  }

  // Отправляем push-уведомление о пробке
  private async sendTrafficAlert(alert: TrafficAlert, userPosition: { lat: number; lng: number }): Promise<void> {
    const congestionLevel = alert.congestionLevel as 'low' | 'moderate' | 'heavy' | 'severe';
    
    await this.pushService.sendTrafficNotification(
      congestionLevel,
      alert.distance,
      alert.estimatedDelay,
      {
        lat: userPosition.lat,
        lng: userPosition.lng,
        address: `${userPosition.lat.toFixed(4)}, ${userPosition.lng.toFixed(4)}`
      }
    );

    console.log(`🚦 Traffic notification sent: ${alert.message}`);
  }

  // Получаем данные о пробках впереди (симуляция)
  private async getTrafficDataAhead(
    map: mapboxgl.Map,
    movement: UserMovement,
    radius: number
  ): Promise<TrafficData[]> {
    // Вычисляем область поиска впереди по направлению движения
    const searchPoints = this.getSearchPointsAhead(movement, radius);

    // Генерируем mock данные о пробках для демонстрации
    const mockTrafficData = this.generateMockTrafficData(searchPoints, movement);
    
    return mockTrafficData;
  }

  // Генерируем mock данные о пробках для демонстрации
  private generateMockTrafficData(searchPoints: { lat: number; lng: number }[], movement: UserMovement): TrafficData[] {
    const trafficData: TrafficData[] = [];
    
    // Симулируем случайные пробки
    searchPoints.forEach((point, index) => {
      const random = Math.random();
      
      if (random > 0.85) { // 15% вероятность пробки
        let congestion: 'low' | 'moderate' | 'heavy' | 'severe';
        
        if (random > 0.98) congestion = 'severe';
        else if (random > 0.94) congestion = 'heavy';
        else if (random > 0.89) congestion = 'moderate';
        else congestion = 'low';

        trafficData.push({
          congestion,
          coordinates: [[point.lng, point.lat]],
          speed: this.getSpeedByCongestion(congestion),
          distance: this.calculateDistance(
            movement.currentPosition.lat,
            movement.currentPosition.lng,
            point.lat,
            point.lng
          )
        });
      }
    });

    return trafficData;
  }

  // Анализируем данные о пробках и создаем уведомления
  private analyzeTrafficData(
    trafficData: TrafficData[],
    movement: UserMovement,
    alertRadius: number
  ): TrafficAlert[] {
    const alerts: TrafficAlert[] = [];

    trafficData.forEach(traffic => {
      if (traffic.distance > alertRadius) return;

      const alert = this.createTrafficAlert(traffic, movement);
      if (alert) {
        alerts.push(alert);
      }
    });

    return alerts;
  }

  // Создаем уведомление о пробке
  private createTrafficAlert(traffic: TrafficData, movement: UserMovement): TrafficAlert | null {
    const alertId = `traffic_${Math.round(traffic.coordinates[0][0] * 1000)}_${Math.round(traffic.coordinates[0][1] * 1000)}`;
    
    let type: 'traffic_ahead' | 'heavy_congestion' | 'severe_jam';
    let severity: 'low' | 'moderate' | 'high';
    let message: string;

    const distanceText = traffic.distance > 1000 ? 
      `${(traffic.distance / 1000).toFixed(1)}${this.t('km') || 'km'}` : 
      `${Math.round(traffic.distance)}${this.t('m') || 'm'}`;

    switch (traffic.congestion) {
      case 'severe':
        type = 'severe_jam';
        severity = 'high';
        message = this.t('trafficSevereMessage')
          .replace('{distance}', distanceText)
          .replace('{delay}', this.calculateDelay(traffic).toString());
        break;
      case 'heavy':
        type = 'heavy_congestion';
        severity = 'high';
        message = this.t('trafficHeavyMessage')
          .replace('{distance}', distanceText)
          .replace('{delay}', this.calculateDelay(traffic).toString());
        break;
      case 'moderate':
        type = 'traffic_ahead';
        severity = 'moderate';
        message = this.t('trafficModerateMessage')
          .replace('{distance}', distanceText)
          .replace('{delay}', this.calculateDelay(traffic).toString());
        break;
      default:
        return null; // Не уведомляем о легком трафике
    }

    return {
      id: alertId,
      type,
      severity,
      distance: traffic.distance,
      estimatedDelay: this.calculateDelay(traffic),
      congestionLevel: traffic.congestion,
      coordinates: {
        lat: traffic.coordinates[0][1],
        lng: traffic.coordinates[0][0]
      },
      message,
      timestamp: Date.now()
    };
  }

  // Вычисляем точки поиска впереди по направлению движения
  private getSearchPointsAhead(movement: UserMovement, radius: number): { lat: number; lng: number }[] {
    const points: { lat: number; lng: number }[] = [];
    const stepDistance = 200; // метры
    const numSteps = Math.ceil(radius / stepDistance);

    for (let i = 1; i <= numSteps; i++) {
      const distance = i * stepDistance;
      const point = this.getPointAtDistance(
        movement.currentPosition.lat,
        movement.currentPosition.lng,
        movement.heading,
        distance
      );
      points.push(point);
    }

    return points;
  }

  // Получаем точку на расстоянии по направлению
  private getPointAtDistance(
    lat: number,
    lng: number,
    bearing: number,
    distance: number
  ): { lat: number; lng: number } {
    const R = 6371e3; // Earth radius in meters
    const lat1 = lat * Math.PI/180;
    const lng1 = lng * Math.PI/180;
    const brng = bearing * Math.PI/180;

    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(distance/R) +
                        Math.cos(lat1) * Math.sin(distance/R) * Math.cos(brng));
    const lng2 = lng1 + Math.atan2(Math.sin(brng) * Math.sin(distance/R) * Math.cos(lat1),
                              Math.cos(distance/R) - Math.sin(lat1) * Math.sin(lat2));

    return {
      lat: lat2 * 180/Math.PI,
      lng: lng2 * 180/Math.PI
    };
  }

  // Вычисляем направление движения
  private calculateBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const latRad1 = lat1 * Math.PI/180;
    const latRad2 = lat2 * Math.PI/180;
    const deltaLng = (lng2-lng1) * Math.PI/180;

    const y = Math.sin(deltaLng) * Math.cos(latRad2);
    const x = Math.cos(latRad1) * Math.sin(latRad2) - Math.sin(latRad1) * Math.cos(latRad2) * Math.cos(deltaLng);

    const brng = Math.atan2(y, x);

    return (brng * 180/Math.PI + 360) % 360;
  }

  // Вычисляем расстояние между точками
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3;
    const latRad1 = lat1 * Math.PI/180;
    const latRad2 = lat2 * Math.PI/180;
    const deltaLat = (lat2-lat1) * Math.PI/180;
    const deltaLng = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
              Math.cos(latRad1) * Math.cos(latRad2) *
              Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  // Получаем скорость по уровню пробки
  private getSpeedByCongestion(congestion: string): number {
    switch (congestion) {
      case 'severe': return 5;
      case 'heavy': return 15;
      case 'moderate': return 30;
      case 'low': return 50;
      default: return 60;
    }
  }

  // Вычисляем задержку
  private calculateDelay(traffic: TrafficData): number {
    const normalSpeed = 60; // км/ч
    const currentSpeed = traffic.speed || this.getSpeedByCongestion(traffic.congestion);
    const distance = traffic.distance / 1000; // км
    
    const normalTime = (distance / normalSpeed) * 60; // минуты
    const currentTime = (distance / currentSpeed) * 60; // минуты
    
    return Math.max(0, Math.round(currentTime - normalTime));
  }

  // Получаем текущее движение
  private getCurrentMovement(): UserMovement | null {
    return this.userMovementHistory[this.userMovementHistory.length - 1] || null;
  }

  // Очищаем старые уведомления
  private cleanupOldAlerts(): void {
    const now = Date.now();
    const maxAge = 10 * 60 * 1000; // 10 минут

    for (const [id, alert] of this.activeAlerts.entries()) {
      if (now - alert.timestamp > maxAge) {
        this.activeAlerts.delete(id);
      }
    }
  }

  // Получаем среднюю скорость движения
  getAverageSpeed(): number {
    if (this.userMovementHistory.length < 2) return 0;
    
    const recentMovements = this.userMovementHistory.slice(-5);
    const totalSpeed = recentMovements.reduce((sum, movement) => sum + movement.speed, 0);
    
    return totalSpeed / recentMovements.length;
  }

  // Проверяем движется ли пользователь
  isUserMoving(): boolean {
    const avgSpeed = this.getAverageSpeed();
    return avgSpeed > 5; // км/ч
  }
} 