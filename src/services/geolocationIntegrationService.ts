import { unifiedGeolocationService, GeolocationPosition, LocationCallback, ErrorCallback } from './unifiedGeolocationService';
import { backgroundGeolocationService } from './backgroundGeolocationService';
import { TrafficAnalysisService } from './trafficAnalysisService';
import { DangerZoneMonitoringService } from './dangerZoneMonitoringService';

/**
 * 🔗 ИНТЕГРАЦИОННЫЙ СЕРВИС ГЕОЛОКАЦИИ
 * 
 * Связывает UnifiedGeolocationService с остальными сервисами RADAR.
 * Обеспечивает единую точку управления всей геолокационной логикой
 * и автоматическую синхронизацию между компонентами.
 * 
 * Возможности:
 * ✅ Единая точка подписки на геолокацию
 * ✅ Автоматическое распределение обновлений между сервисами
 * ✅ Управление фоновым отслеживанием
 * ✅ Интеграция с системой безопасности RADAR
 * ✅ Адаптивные режимы работы
 * ✅ Централизованная обработка ошибок
 */
export class GeolocationIntegrationService {
  private static instance: GeolocationIntegrationService;
  
  // Интегрируемые сервисы
  private trafficAnalysis = TrafficAnalysisService.getInstance();
  private dangerZoneMonitor = DangerZoneMonitoringService.getInstance();
  
  // Состояние интеграции
  private isInitialized = false;
  private isActive = false;
  private currentWatchId: string | null = null;
  
  // Обработчики событий
  private locationCallbacks: Set<LocationCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  
  // Статистика и мониторинг
  private updateCount = 0;
  private lastUpdate: number | null = null;
  private errorCount = 0;
  
  private constructor() {
    console.log('🔗 GeolocationIntegrationService: Инициализация...');
  }
  
  public static getInstance(): GeolocationIntegrationService {
    if (!GeolocationIntegrationService.instance) {
      GeolocationIntegrationService.instance = new GeolocationIntegrationService();
    }
    return GeolocationIntegrationService.instance;
  }
  
  /**
   * 🚀 ИНИЦИАЛИЗАЦИЯ ИНТЕГРАЦИИ
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('⚠️ GeolocationIntegrationService уже инициализирован');
      return;
    }
    
    console.log('🚀 GeolocationIntegrationService: Инициализация интеграции...');
    
    try {
      // Инициализируем фоновый сервис
      await backgroundGeolocationService.initialize();
      
      // Подписываемся на обновления от UnifiedGeolocationService
      unifiedGeolocationService.onLocationUpdate(this.handleLocationUpdate.bind(this));
      unifiedGeolocationService.onError(this.handleLocationError.bind(this));
      
      // Подписываемся на обновления от BackgroundGeolocationService
      backgroundGeolocationService.onLocationUpdate(this.handleLocationUpdate.bind(this));
      backgroundGeolocationService.onStatusChange(this.handleBackgroundStatusChange.bind(this));
      
      this.isInitialized = true;
      console.log('✅ GeolocationIntegrationService инициализирован');
      
    } catch (error) {
      console.error('❌ Ошибка инициализации GeolocationIntegrationService:', error);
      throw error;
    }
  }
  
  /**
   * 🎯 ОСНОВНЫЕ МЕТОДЫ УПРАВЛЕНИЯ
   */
  
  // Запустить отслеживание геолокации
  public async startTracking(): Promise<void> {
    console.log('📍 GeolocationIntegrationService: Запуск отслеживания...');
    
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    if (this.isActive) {
      console.log('⚠️ Отслеживание уже активно');
      return;
    }
    
    try {
      // Получаем начальную позицию
      const initialPosition = await unifiedGeolocationService.getCurrentPosition();
      console.log('📍 Начальная позиция получена:', initialPosition);
      
      // Запускаем отслеживание
      this.currentWatchId = unifiedGeolocationService.startWatching(
        this.handleLocationUpdate.bind(this)
      );
      
      // Запускаем мониторинг опасных зон
      this.dangerZoneMonitor.startMonitoring({
        lat: initialPosition.lat,
        lng: initialPosition.lng
      });
      
      this.isActive = true;
      this.handleLocationUpdate(initialPosition);
      
      console.log('✅ Отслеживание геолокации запущено');
      
    } catch (error) {
      console.error('❌ Ошибка запуска отслеживания:', error);
      this.handleLocationError(`Ошибка запуска отслеживания: ${error}`);
      throw error;
    }
  }
  
  // Остановить отслеживание геолокации
  public stopTracking(): void {
    console.log('🛑 GeolocationIntegrationService: Остановка отслеживания...');
    
    if (!this.isActive) {
      console.log('⚠️ Отслеживание не активно');
      return;
    }
    
    try {
      // Останавливаем отслеживание
      if (this.currentWatchId) {
        unifiedGeolocationService.stopWatching(this.currentWatchId);
        this.currentWatchId = null;
      }
      
      // Останавливаем мониторинг опасных зон
      this.dangerZoneMonitor.stopMonitoring();
      
      this.isActive = false;
      console.log('✅ Отслеживание геолокации остановлено');
      
    } catch (error) {
      console.error('❌ Ошибка остановки отслеживания:', error);
    }
  }
  
  // Запустить фоновое отслеживание
  public async startBackgroundTracking(): Promise<void> {
    console.log('🌃 GeolocationIntegrationService: Запуск фонового отслеживания...');
    
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    try {
      // Запускаем фоновое отслеживание через backgroundGeolocationService
      await backgroundGeolocationService.startBackgroundTracking();
      console.log('✅ Фоновое отслеживание запущено');
      
    } catch (error) {
      console.error('❌ Ошибка запуска фонового отслеживания:', error);
      this.handleLocationError(`Ошибка фонового отслеживания: ${error}`);
      throw error;
    }
  }
  
  // Остановить фоновое отслеживание
  public async stopBackgroundTracking(): Promise<void> {
    console.log('🛑 GeolocationIntegrationService: Остановка фонового отслеживания...');
    
    try {
      await backgroundGeolocationService.stopBackgroundTracking();
      console.log('✅ Фоновое отслеживание остановлено');
    } catch (error) {
      console.error('❌ Ошибка остановки фонового отслеживания:', error);
    }
  }
  
  /**
   * 📍 ОБРАБОТКА ОБНОВЛЕНИЙ ПОЗИЦИИ
   */
  
  private handleLocationUpdate(position: GeolocationPosition): void {
    console.log('📍 GeolocationIntegrationService: Обновление позиции:', position);
    
    this.updateCount++;
    this.lastUpdate = position.timestamp;
    
    try {
      // Обновляем TrafficAnalysisService
      const movement = this.trafficAnalysis.updateUserPosition({
        lat: position.lat,
        lng: position.lng
      });
      
      if (movement) {
        console.log(`🚗 Движение обновлено: скорость ${movement.speed.toFixed(1)} км/ч`);
      }
      
      // Обновляем DangerZoneMonitoringService
      this.dangerZoneMonitor.updateUserLocation({
        lat: position.lat,
        lng: position.lng
      });
      
      // Уведомляем подписчиков
      this.locationCallbacks.forEach(callback => {
        try {
          callback(position);
        } catch (error) {
          console.error('❌ Ошибка в callback обновления позиции:', error);
        }
      });
      
    } catch (error) {
      console.error('❌ Ошибка обработки обновления позиции:', error);
      this.errorCount++;
    }
  }
  
  private handleLocationError(error: string): void {
    console.error('❌ GeolocationIntegrationService: Ошибка геолокации:', error);
    
    this.errorCount++;
    
    // Уведомляем подписчиков об ошибке
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (callbackError) {
        console.error('❌ Ошибка в callback ошибки:', callbackError);
      }
    });
  }
  
  private handleBackgroundStatusChange(status: any): void {
    console.log('📊 GeolocationIntegrationService: Изменение статуса фонового отслеживания:', status);
  }
  
  /**
   * 🎛️ УПРАВЛЕНИЕ РЕЖИМАМИ
   */
  
  // Переключить в режим высокой точности
  public setHighAccuracyMode(): void {
    console.log('🎯 GeolocationIntegrationService: Режим высокой точности');
    unifiedGeolocationService.setHighAccuracyMode();
    backgroundGeolocationService.setHighAccuracyMode();
  }
  
  // Переключить в режим энергосбережения
  public setEnergyMode(): void {
    console.log('🔋 GeolocationIntegrationService: Режим энергосбережения');
    unifiedGeolocationService.setEnergyModeEnergeMode();
    backgroundGeolocationService.setEnergyModeMode();
  }
  
  // Адаптивный режим
  public setAdaptiveMode(): void {
    console.log('🤖 GeolocationIntegrationService: Адаптивный режим');
    unifiedGeolocationService.setAdaptiveMode();
    backgroundGeolocationService.setAdaptiveMode();
  }
  
  /**
   * 📡 СОБЫТИЯ И ПОДПИСКИ
   */
  
  // Подписаться на обновления позиции
  public onLocationUpdate(callback: LocationCallback): void {
    this.locationCallbacks.add(callback);
  }
  
  // Отписаться от обновлений позиции
  public offLocationUpdate(callback: LocationCallback): void {
    this.locationCallbacks.delete(callback);
  }
  
  // Подписаться на ошибки
  public onError(callback: ErrorCallback): void {
    this.errorCallbacks.add(callback);
  }
  
  // Отписаться от ошибок
  public offError(callback: ErrorCallback): void {
    this.errorCallbacks.delete(callback);
  }
  
  /**
   * 📊 ПОЛУЧЕНИЕ СОСТОЯНИЯ
   */
  
  public getStatus() {
    return {
      isInitialized: this.isInitialized,
      isActive: this.isActive,
      isBackgroundActive: backgroundGeolocationService.isActive(),
      updateCount: this.updateCount,
      errorCount: this.errorCount,
      lastUpdate: this.lastUpdate,
      unifiedState: unifiedGeolocationService.getState(),
      backgroundStatus: backgroundGeolocationService.getStatus(),
      lastKnownPosition: unifiedGeolocationService.getLastKnownPosition()
    };
  }
  
  public isTracking(): boolean {
    return this.isActive;
  }
  
  public isBackgroundTracking(): boolean {
    return backgroundGeolocationService.isActive();
  }
  
  public getLastKnownPosition(): GeolocationPosition | null {
    return unifiedGeolocationService.getLastKnownPosition();
  }
  
  /**
   * 🧹 ОЧИСТКА РЕСУРСОВ
   */
  
  public async dispose(): Promise<void> {
    console.log('🧹 GeolocationIntegrationService: Очистка ресурсов...');
    
    // Останавливаем отслеживание
    this.stopTracking();
    
    // Останавливаем фоновое отслеживание
    if (this.isBackgroundTracking()) {
      await this.stopBackgroundTracking();
    }
    
    // Очищаем callbacks
    this.locationCallbacks.clear();
    this.errorCallbacks.clear();
    
    // Очищаем подчинённые сервисы
    await backgroundGeolocationService.dispose();
    await unifiedGeolocationService.dispose();
    
    this.isInitialized = false;
    console.log('✅ Ресурсы GeolocationIntegrationService очищены');
  }
}

// Экспорт синглтона
export const geolocationIntegration = GeolocationIntegrationService.getInstance(); 