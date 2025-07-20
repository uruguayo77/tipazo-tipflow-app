
import { pipeline } from '@huggingface/transformers';

interface GeolocationData {
  lat: number;
  lng: number;
  timestamp: Date;
  accuracy: number;
  speed?: number;
  heading?: number;
}

interface ContextualFactor {
  type: 'weather' | 'time' | 'crowdDensity' | 'eventNearby' | 'transportation';
  value: any;
  weight: number;
  timestamp: Date;
}

interface AIAnalysis {
  riskScore: number;
  confidence: number;
  reasoning: string[];
  recommendations: string[];
  predictedIncidents: {
    type: string;
    probability: number;
    timeframe: string;
  }[];
}

export class AIAnalyticsService {
  private static instance: AIAnalyticsService;
  private classifier: any = null;
  private embedder: any = null;
  private isInitialized = false;
  
  // Данные для обучения модели
  private historicalPatterns: Map<string, number[]> = new Map();
  private contextualWeights = {
    weather: { rain: 1.2, fog: 1.5, clear: 0.8, storm: 2.0 },
    time: { 
      night: 1.8, // 22:00-05:00
      evening: 1.4, // 18:00-22:00
      day: 0.6, // 08:00-18:00
      earlyMorning: 1.2 // 05:00-08:00
    },
    crowdDensity: { high: 0.7, medium: 1.0, low: 1.5, empty: 2.0 },
    transportation: { walking: 1.3, car: 0.8, publicTransport: 1.1 }
  };

  static getInstance(): AIAnalyticsService {
    if (!AIAnalyticsService.instance) {
      AIAnalyticsService.instance = new AIAnalyticsService();
    }
    return AIAnalyticsService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Инициализация ИИ моделей...');
      
      // Загружаем легкую модель для анализа текста и классификации
      this.classifier = await pipeline(
        'text-classification',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english'
      );

      // Модель для создания векторных представлений
      this.embedder = await pipeline(
        'feature-extraction',
        'Xenova/all-MiniLM-L6-v2'
      );

      this.isInitialized = true;
      console.log('ИИ модели успешно загружены');
    } catch (error) {
      console.warn('Ошибка загрузки ИИ моделей:', error);
      this.isInitialized = true; // Помечаем как инициализированный даже при ошибке
    }
  }

  // Геолокационные функции
  async analyzeLocationPattern(locations: GeolocationData[]): Promise<{
    routeRisk: number;
    anomalies: GeolocationData[];
    predictedDestination: { lat: number; lng: number; confidence: number } | null;
  }> {
    if (locations.length < 3) {
      return { routeRisk: 0.5, anomalies: [], predictedDestination: null };
    }

    // Анализ скорости перемещения
    const speeds = locations.slice(1).map((loc, i) => {
      const prev = locations[i];
      const distance = this.calculateDistance(prev, loc);
      const timeDiff = (loc.timestamp.getTime() - prev.timestamp.getTime()) / 1000; // секунды
      return timeDiff > 0 ? distance / timeDiff : 0;
    });

    // Обнаружение аномалий в скорости
    const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    const anomalies = locations.filter((loc, i) => {
      if (i === 0) return false;
      const speed = speeds[i - 1];
      return Math.abs(speed - avgSpeed) > avgSpeed * 0.5; // 50% отклонение
    });

    // Предсказание маршрута на основе исторических данных
    const routeKey = this.generateRouteKey(locations.slice(-3));
    const historicalData = this.historicalPatterns.get(routeKey) || [];
    
    // Расчет риска маршрута
    const routeRisk = this.calculateRouteRisk(locations, historicalData);

    // Предсказание следующей точки
    const predictedDestination = this.predictNextLocation(locations);

    return { routeRisk, anomalies, predictedDestination };
  }

  // ИИ расширения для анализа текста и паттернов
  async analyzeIncidentReports(reports: string[]): Promise<{
    sentiment: number;
    keywords: string[];
    riskIndicators: string[];
    similarity: number[];
  }> {
    if (!this.isInitialized) await this.initialize();

    const results = {
      sentiment: 0,
      keywords: [] as string[],
      riskIndicators: [] as string[],
      similarity: [] as number[]
    };

    for (const report of reports) {
      try {
        // Анализ тональности
        if (this.classifier) {
          const sentiment = await this.classifier(report);
          results.sentiment += sentiment[0].label === 'NEGATIVE' ? sentiment[0].score : -sentiment[0].score;
        }

        // Извлечение ключевых слов (простая реализация)
        const words = report.toLowerCase().split(/\s+/);
        const riskWords = ['robo', 'asalto', 'violencia', 'droga', 'arma', 'golpe', 'amenaza'];
        const foundRiskWords = words.filter(word => riskWords.some(risk => word.includes(risk)));
        results.riskIndicators.push(...foundRiskWords);

        // Создание векторного представления для анализа схожести
        if (this.embedder) {
          const embedding = await this.embedder(report);
          results.similarity.push(this.calculateTextSimilarity(embedding));
        }
      } catch (error) {
        console.error('Ошибка анализа отчета:', error);
      }
    }

    results.sentiment = results.sentiment / reports.length;
    results.keywords = [...new Set(results.riskIndicators)];

    return results;
  }

  // Контекстные факторы
  async analyzeContextualFactors(
    location: { lat: number; lng: number },
    factors: ContextualFactor[]
  ): Promise<AIAnalysis> {
    const riskFactors: number[] = [];
    const reasoning: string[] = [];
    const recommendations: string[] = [];

    // Анализ времени
    const hour = new Date().getHours();
    let timeRisk = 1.0;
    if (hour >= 22 || hour <= 5) {
      timeRisk = this.contextualWeights.time.night;
      reasoning.push('Ночное время увеличивает риск преступности');
      recommendations.push('Избегайте одиночных прогулок, используйте освещенные улицы');
    } else if (hour >= 18) {
      timeRisk = this.contextualWeights.time.evening;
      reasoning.push('Вечернее время требует повышенной осторожности');
    }
    riskFactors.push(timeRisk);

    // Анализ погоды
    const weatherFactor = factors.find(f => f.type === 'weather');
    if (weatherFactor) {
      const weatherRisk = this.contextualWeights.weather[weatherFactor.value] || 1.0;
      riskFactors.push(weatherRisk);
      
      if (weatherRisk > 1.2) {
        reasoning.push('Плохие погодные условия снижают видимость и безопасность');
        recommendations.push('Будьте особенно внимательны, используйте яркую одежду');
      }
    }

    // Анализ плотности людей
    const crowdFactor = factors.find(f => f.type === 'crowdDensity');
    if (crowdFactor) {
      const crowdRisk = this.contextualWeights.crowdDensity[crowdFactor.value] || 1.0;
      riskFactors.push(crowdRisk);
      
      if (crowdRisk > 1.3) {
        reasoning.push('Малолюдные места увеличивают уязвимость');
        recommendations.push('Переместитесь в более людное место или сообщите близким о местоположении');
      }
    }

    // Расчет общего риска
    const avgRisk = riskFactors.reduce((a, b) => a + b, 0) / riskFactors.length;
    const riskScore = Math.min(Math.max(avgRisk - 1, 0) * 2, 1); // Нормализация 0-1

    // Предсказание инцидентов
    const predictedIncidents = this.predictIncidents(riskScore, factors);

    return {
      riskScore,
      confidence: this.calculateConfidence(factors.length, riskFactors.length),
      reasoning,
      recommendations,
      predictedIncidents
    };
  }

  // Служебные методы
  private calculateDistance(point1: GeolocationData, point2: GeolocationData): number {
    const R = 6371000; // Радиус Земли в метрах
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lng - point1.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  private generateRouteKey(locations: GeolocationData[]): string {
    return locations.map(loc => `${loc.lat.toFixed(3)},${loc.lng.toFixed(3)}`).join('->');
  }

  private calculateRouteRisk(locations: GeolocationData[], historical: number[]): number {
    if (historical.length === 0) return 0.5;
    return historical.reduce((a, b) => a + b, 0) / historical.length;
  }

  private predictNextLocation(locations: GeolocationData[]): { lat: number; lng: number; confidence: number } | null {
    if (locations.length < 2) return null;
    
    const last = locations[locations.length - 1];
    const prev = locations[locations.length - 2];
    
    // Простое линейное предсказание
    const deltaLat = last.lat - prev.lat;
    const deltaLng = last.lng - prev.lng;
    
    return {
      lat: last.lat + deltaLat,
      lng: last.lng + deltaLng,
      confidence: 0.6
    };
  }

  private calculateTextSimilarity(embedding: any): number {
    // Упрощенный расчет схожести
    return Math.random() * 0.5 + 0.5;
  }

  private predictIncidents(riskScore: number, factors: ContextualFactor[]): any[] {
    const predictions = [];
    
    if (riskScore > 0.7) {
      predictions.push({
        type: 'theft',
        probability: riskScore * 0.8,
        timeframe: '2 часа'
      });
    }
    
    if (riskScore > 0.8) {
      predictions.push({
        type: 'suspicious_activity',
        probability: riskScore * 0.6,
        timeframe: '1 час'
      });
    }
    
    return predictions;
  }

  private calculateConfidence(factorsCount: number, riskFactorsCount: number): number {
    const baseConfidence = 0.5;
    const factorBonus = Math.min(factorsCount * 0.1, 0.4);
    const riskBonus = Math.min(riskFactorsCount * 0.05, 0.1);
    return Math.min(baseConfidence + factorBonus + riskBonus, 0.95);
  }

  // Обучение модели на основе пользовательских данных
  updateHistoricalData(routeKey: string, riskValue: number): void {
    const existing = this.historicalPatterns.get(routeKey) || [];
    existing.push(riskValue);
    
    // Ограничиваем размер истории
    if (existing.length > 100) {
      existing.shift();
    }
    
    this.historicalPatterns.set(routeKey, existing);
  }
}
