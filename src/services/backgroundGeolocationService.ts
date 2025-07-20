import { unifiedGeolocationService, GeolocationPosition } from './unifiedGeolocationService';
import { DangerZoneMonitoringService } from './dangerZoneMonitoringService';
import { TrafficAnalysisService } from './trafficAnalysisService';

/**
 * 🌃 СЕРВИС ФОНОВОЙ ГЕОЛОКАЦИИ
 * 
 * Восстановленный сервис для обратной совместимости.
 * Теперь работает через UnifiedGeolocationService и интегрируется
 * с системами безопасности RADAR.
 * 
 * Возможности:
 * ✅ Фоновое отслеживание местоположения
 * ✅ Интеграция с мониторингом опасных зон
 * ✅ Адаптивные режимы энергосбережения
 * ✅ Автоматическое переключение точности
 * ✅ Обработка ошибок и fallback
 */
export class BackgroundGeolocationService {
  private static instance: BackgroundGeolocationService;
  
  private isInitialized = false;
  private isBackgroundActive = false;
  private currentWatchId: string | null = null;
  
  // Интеграция с другими сервисами
  private dangerZoneMonitor = DangerZoneMonitoringService.getInstance();
  private trafficAnalysis = TrafficAnalysisService.getInstance();
  
  // Callbacks для обновлений
  private locationUpdateCallbacks: Set<(position: GeolocationPosition) => void> = new Set();
  private statusChangeCallbacks: Set<(status: BackgroundStatus) => void> = new Set();
  
  // Состояние сервиса
  private currentStatus: BackgroundStatus = {
    isActive: false,
    isInDangerZone: false,
    accuracyMode: 'medium',
    batteryOptimized: true,
    lastUpdate: null,
    error: null
  };
  
  private constructor() {
    console.log('🌃 BackgroundGeolocationService: Инициализация...');
  }
  
  public static getInstance(): BackgroundGeolocationService {
    if (!BackgroundGeolocationService.instance) {
      BackgroundGeolocationService.instance = new BackgroundGeolocationService();
    }
    return BackgroundGeolocationService.instance;
  }
  
  /**
   * 🚀 ИНИЦИАЛИЗАЦИЯ СЕРВИСА
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('⚠️ BackgroundGeolocationService уже инициализирован');
      return;
    }
    
    console.log('🚀 BackgroundGeolocationService: Инициализация...');
    
    try {
      // Подписываемся на обновления позиции от унифицированного сервиса
      unifiedGeolocationService.onLocationUpdate(this.handleLocationUpdate.bind(this));
      unifiedGeolocationService.onError(this.handleLocationError.bind(this));
      
      // Настраиваем адаптивный режим по умолчанию
      unifiedGeolocationService.setAdaptiveMode();
      
      this.isInitialized = true;
      this.updateStatus({ isActive: false, error: null });
      
      console.log('✅ BackgroundGeolocationService инициализирован');
      
    } catch (error) {
      console.error('❌ Ошибка инициализации BackgroundGeolocationService:', error);
      this.updateStatus({ error: `Ошибка инициализации: ${error}` });
      throw error;
    }
  }
  
  /**
   * 🌃 УПРАВЛЕНИЕ ФОНОВЫМ ОТСЛЕЖИВАНИЕМ
   */
  
  // Запустить фоновое отслеживание
  public async startBackgroundTracking(): Promise<void> {
    console.log('🌃 BackgroundGeolocationService: Запуск фонового отслеживания...');
    
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    if (this.isBackgroundActive) {
      console.log('⚠️ Фоновое отслеживание уже активно');
      return;
    }
    
    try {
      // Запускаем фоновое отслеживание через унифицированный сервис
      await unifiedGeolocationService.startBackgroundTracking();
      
      // Запускаем обычное отслеживание как дополнение
      this.currentWatchId = unifiedGeolocationService.startWatching(
        this.handleLocationUpdate.bind(this)
      );
      
      this.isBackgroundActive = true;
      this.updateStatus({ 
        isActive: true, 
        error: null,
        lastUpdate: Date.now()
      });
      
      console.log('✅ Фоновое отслеживание запущено');
      
    } catch (error) {
      console.error('❌ Ошибка запуска фонового отслеживания:', error);
      this.updateStatus({ error: `Ошибка запуска: ${error}` });
      throw error;
    }
  }
  
  // Остановить фоновое отслеживание
  public async stopBackgroundTracking(): Promise<void> {
    console.log('🛑 BackgroundGeolocationService: Остановка фонового отслеживания...');
    
    if (!this.isBackgroundActive) {
      console.log('⚠️ Фоновое отслеживание не активно');
      return;
    }
    
    try {
      // Останавливаем фоновое отслеживание
      await unifiedGeolocationService.stopBackgroundTracking();
      
      // Останавливаем обычное отслеживание
      if (this.currentWatchId) {
        unifiedGeolocationService.stopWatching(this.currentWatchId);
        this.currentWatchId = null;
      }
      
      this.isBackgroundActive = false;
      this.updateStatus({ 
        isActive: false,
        error: null
      });
      
      console.log('✅ Фоновое отслеживание остановлено');
      
    } catch (error) {
      console.error('❌ Ошибка остановки фонового отслеживания:', error);
      this.updateStatus({ error: `Ошибка остановки: ${error}` });
    }
  }
  
  /**
   * 🎛️ АДАПТИВНЫЕ РЕЖИМЫ
   */
  
  // Переключить в режим высокой точности (опасная зона)
  public setHighAccuracyMode(): void {
    console.log('🎯 BackgroundGeolocationService: Режим высокой точности');
    unifiedGeolocationService.setHighAccuracyMode();
    this.updateStatus({ 
      accuracyMode: 'high',
      batteryOptimized: false
    });
  }
  
  // Переключить в режим энергосбережения (безопасная зона)
  public setEnergyModeMode(): void {
    console.log('🔋 BackgroundGeolocationService: Режим энергосбережения');
    unifiedGeolocationService.setEnergyModeEnergeMode();
    this.updateStatus({ 
      accuracyMode: 'low',
      batteryOptimized: true
    });
  }
  
  // Адаптивный режим (автоматическое переключение)
  public setAdaptiveMode(): void {
    console.log('🤖 BackgroundGeolocationService: Адаптивный режим');
    unifiedGeolocationService.setAdaptiveMode();
    this.updateStatus({ 
      accuracyMode: 'medium',
      batteryOptimized: true
    });
  }
  
  /**
   * 📍 ОБРАБОТКА ОБНОВЛЕНИЙ ПОЗИЦИИ
   */
  
  private handleLocationUpdate(position: GeolocationPosition): void {
    console.log('📍 BackgroundGeolocationService: Обновление позиции:', position);
    
    // Обновляем статус
    this.updateStatus({
      lastUpdate: position.timestamp,
      error: null
    });
    
    // Уведомляем подписчиков
    this.locationUpdateCallbacks.forEach(callback => {
      try {
        callback(position);
      } catch (error) {
        console.error('❌ Ошибка в callback обновления позиции:', error);
      }
    });
    
    // Проверяем опасные зоны и адаптируем режим
    this.checkDangerZonesAndAdapt(position);
    
    // Отправляем данные в трафик-анализ
    this.trafficAnalysis.updateLocation(position.lat, position.lng);
  }
  
  private handleLocationError(error: string): void {
    console.error('❌ BackgroundGeolocationService: Ошибка геолокации:', error);
    this.updateStatus({ error });
  }
  
  /**
   * 🚨 ИНТЕГРАЦИЯ С СИСТЕМОЙ БЕЗОПАСНОСТИ
   */
  
  private async checkDangerZonesAndAdapt(position: GeolocationPosition): Promise<void> {
    try {
      // Проверяем, находимся ли в опасной зоне
      const isInDangerZone = await this.dangerZoneMonitor.checkIfInDangerZone(
        position.lat, 
        position.lng
      );
      
      const wasInDangerZone = this.currentStatus.isInDangerZone;
      
      if (isInDangerZone !== wasInDangerZone) {
        console.log(`🚨 BackgroundGeolocationService: Изменение статуса опасной зоны: ${isInDangerZone}`);
        
        // Адаптируем режим точности
        if (isInDangerZone) {
          // Вошли в опасную зону - повышаем точность
          this.setHighAccuracyMode();
          console.log('🎯 Повышена точность: вход в опасную зону');
        } else {
          // Вышли из опасной зоны - возвращаем адаптивный режим
          this.setAdaptiveMode();
          console.log('🔋 Возвращен адаптивный режим: выход из опасной зоны');
        }
        
        this.updateStatus({ isInDangerZone });
      }
      
    } catch (error) {
      console.error('❌ Ошибка проверки опасных зон:', error);
    }
  }
  
  /**
   * 📡 СОБЫТИЯ И ПОДПИСКИ
   */
  
  // Подписаться на обновления позиции
  public onLocationUpdate(callback: (position: GeolocationPosition) => void): void {
    this.locationUpdateCallbacks.add(callback);
  }
  
  // Отписаться от обновлений позиции
  public offLocationUpdate(callback: (position: GeolocationPosition) => void): void {
    this.locationUpdateCallbacks.delete(callback);
  }
  
  // Подписаться на изменения статуса
  public onStatusChange(callback: (status: BackgroundStatus) => void): void {
    this.statusChangeCallbacks.add(callback);
  }
  
  // Отписаться от изменений статуса
  public offStatusChange(callback: (status: BackgroundStatus) => void): void {
    this.statusChangeCallbacks.delete(callback);
  }
  
  /**
   * 📊 ПОЛУЧЕНИЕ СОСТОЯНИЯ
   */
  
  public getStatus(): BackgroundStatus {
    return { ...this.currentStatus };
  }
  
  public isActive(): boolean {
    return this.isBackgroundActive;
  }
  
  public getLastKnownPosition(): GeolocationPosition | null {
    return unifiedGeolocationService.getLastKnownPosition();
  }
  
  /**
   * 🔧 ПРИВАТНЫЕ МЕТОДЫ
   */
  
  private updateStatus(newStatus: Partial<BackgroundStatus>): void {
    const oldStatus = { ...this.currentStatus };
    this.currentStatus = { ...this.currentStatus, ...newStatus };
    
    // Уведомляем подписчиков только если статус реально изменился
    if (JSON.stringify(oldStatus) !== JSON.stringify(this.currentStatus)) {
      console.log('📊 BackgroundGeolocationService: Статус обновлен:', this.currentStatus);
      
      this.statusChangeCallbacks.forEach(callback => {
        try {
          callback(this.currentStatus);
        } catch (error) {
          console.error('❌ Ошибка в callback изменения статуса:', error);
        }
      });
    }
  }
  
  /**
   * 🧹 ОЧИСТКА РЕСУРСОВ
   */
  
  public async dispose(): Promise<void> {
    console.log('🧹 BackgroundGeolocationService: Очистка ресурсов...');
    
    // Останавливаем фоновое отслеживание
    if (this.isBackgroundActive) {
      await this.stopBackgroundTracking();
    }
    
    // Очищаем callbacks
    this.locationUpdateCallbacks.clear();
    this.statusChangeCallbacks.clear();
    
    // Отписываемся от унифицированного сервиса
    // (callbacks будут очищены автоматически при dispose унифицированного сервиса)
    
    this.isInitialized = false;
    console.log('✅ Ресурсы BackgroundGeolocationService очищены');
  }
}

/**
 * 📊 ИНТЕРФЕЙСЫ
 */

export interface BackgroundStatus {
  isActive: boolean;
  isInDangerZone: boolean;
  accuracyMode: 'high' | 'medium' | 'low';
  batteryOptimized: boolean;
  lastUpdate: number | null;
  error: string | null;
}

// Экспорт синглтона для обратной совместимости
export const backgroundGeolocationService = BackgroundGeolocationService.getInstance(); 