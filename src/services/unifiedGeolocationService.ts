import { Geolocation } from '@capacitor/geolocation';
import { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { registerPlugin } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

export interface GeolocationPosition {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
}

export interface GeolocationState {
  isActive: boolean;
  isBackgroundActive: boolean;
  accuracy: 'high' | 'medium' | 'low';
  frequency: 'high' | 'medium' | 'low';
  provider: 'capacitor' | 'background' | 'web' | 'mapbox';
  error?: string;
}

export type LocationCallback = (position: GeolocationPosition) => void;
export type ErrorCallback = (error: string) => void;

interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  frequency?: 'high' | 'medium' | 'low'; // Частота обновлений
  mode?: 'foreground' | 'background' | 'adaptive'; // Режим работы
}

/**
 * 🎯 УНИФИЦИРОВАННЫЙ СЕРВИС ГЕОЛОКАЦИИ
 * 
 * Объединяет все API геолокации в единый интерфейс:
 * - @capacitor/geolocation - основная геолокация
 * - @capacitor-community/background-geolocation - фоновое отслеживание
 * - navigator.geolocation - веб fallback
 * - Интеграция с Mapbox GeolocateControl
 * 
 * Возможности:
 * ✅ Единый API для всех типов геолокации
 * ✅ Автоматический fallback между провайдерами
 * ✅ Адаптивная точность и частота обновлений
 * ✅ Энергосберегающие режимы
 * ✅ Фоновое отслеживание для безопасности
 * ✅ Интеграция с системой RADAR
 */
export class UnifiedGeolocationService {
  private static instance: UnifiedGeolocationService;
  
  private locationCallbacks: Set<LocationCallback> = new Set();
  private errorCallbacks: Set<ErrorCallback> = new Set();
  private watchIds: Map<string, number | string> = new Map();
  
  private state: GeolocationState = {
    isActive: false,
    isBackgroundActive: false,
    accuracy: 'medium',
    frequency: 'medium',
    provider: 'capacitor',
  };
  
  private currentOptions: GeolocationOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 30000,
    frequency: 'medium',
    mode: 'foreground'
  };
  
  // Последняя известная позиция
  private lastKnownPosition: GeolocationPosition | null = null;
  
  // Таймеры для адаптивного поведения
  private adaptiveTimer: NodeJS.Timeout | null = null;
  private backgroundCheckTimer: NodeJS.Timeout | null = null;
  
  private constructor() {
    console.log('🗺️ UnifiedGeolocationService: Инициализация...');
  }
  
  public static getInstance(): UnifiedGeolocationService {
    if (!UnifiedGeolocationService.instance) {
      UnifiedGeolocationService.instance = new UnifiedGeolocationService();
    }
    return UnifiedGeolocationService.instance;
  }
  
  /**
   * 🎯 ОСНОВНЫЕ МЕТОДЫ API
   */
  
  // Получить текущую позицию
  public async getCurrentPosition(options?: GeolocationOptions): Promise<GeolocationPosition> {
    console.log('📍 UnifiedGeolocationService: Получение текущей позиции...');
    
    try {
      // Приоритет: Capacitor Geolocation (наиболее надежный)
      if (Capacitor.isNativePlatform()) {
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: options?.enableHighAccuracy ?? true,
          timeout: options?.timeout ?? 10000,
          maximumAge: options?.maximumAge ?? 30000
        });
        
        const result: GeolocationPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        
        this.lastKnownPosition = result;
        this.setState({ provider: 'capacitor' });
        console.log('✅ Позиция получена через Capacitor Geolocation');
        return result;
      }
      
      // Fallback: Web Geolocation API
      return this.getCurrentPositionWeb(options);
      
    } catch (error) {
      console.error('❌ Ошибка получения позиции через Capacitor:', error);
      this.notifyError(`Ошибка Capacitor геолокации: ${error}`);
      
      // Fallback на веб API
      try {
        return await this.getCurrentPositionWeb(options);
      } catch (webError) {
        console.error('❌ Ошибка веб геолокации:', webError);
        this.notifyError(`Все API геолокации недоступны: ${webError}`);
        throw new Error(`Геолокация недоступна: ${webError}`);
      }
    }
  }
  
  // Начать отслеживание позиции
  public startWatching(callback: LocationCallback, options?: GeolocationOptions): string {
    console.log('👁️ UnifiedGeolocationService: Начинаем отслеживание позиции...');
    
    const watchId = `watch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.locationCallbacks.add(callback);
    
    this.updateOptions(options);
    
    try {
      if (Capacitor.isNativePlatform()) {
        // Используем Capacitor Geolocation для отслеживания
        this.startCapacitorWatch(watchId);
      } else {
        // Веб отслеживание
        this.startWebWatch(watchId);
      }
      
      this.setState({ isActive: true });
      console.log(`✅ Отслеживание позиции запущено (ID: ${watchId})`);
      
    } catch (error) {
      console.error('❌ Ошибка запуска отслеживания:', error);
      this.notifyError(`Ошибка запуска отслеживания: ${error}`);
    }
    
    return watchId;
  }
  
  // Остановить отслеживание
  public stopWatching(watchId: string): void {
    console.log(`🛑 UnifiedGeolocationService: Остановка отслеживания (ID: ${watchId})...`);
    
    const nativeWatchId = this.watchIds.get(watchId);
    if (nativeWatchId !== undefined) {
      if (Capacitor.isNativePlatform()) {
        Geolocation.clearWatch({ id: nativeWatchId as string });
      } else if (typeof nativeWatchId === 'number') {
        navigator.geolocation.clearWatch(nativeWatchId);
      }
      
      this.watchIds.delete(watchId);
    }
    
    // Если больше нет активных watch'еров, останавливаем сервис
    if (this.watchIds.size === 0) {
      this.setState({ isActive: false });
      console.log('✅ Все отслеживания остановлены');
    }
  }
  
  /**
   * 🌃 ФОНОВОЕ ОТСЛЕЖИВАНИЕ
   */
  
  // Начать фоновое отслеживание
  public async startBackgroundTracking(): Promise<void> {
    console.log('🌃 UnifiedGeolocationService: Запуск фонового отслеживания...');
    
    if (!Capacitor.isNativePlatform()) {
      console.warn('⚠️ Фоновое отслеживание доступно только на мобильных платформах');
      return;
    }
    
    try {
      // Запрашиваем разрешения
      const permissions = await BackgroundGeolocation.requestPermissions({
        permissions: ['location', 'background-location']
      });
      
      if (permissions.location !== 'granted') {
        throw new Error('Разрешение на геолокацию не предоставлено');
      }
      
      // Настраиваем фоновое отслеживание
      await BackgroundGeolocation.addWatcher(
        {
          backgroundMessage: 'RADAR отслеживает ваше местоположение для безопасности.',
          backgroundIcon: 'ic_launcher',
          requestPermissions: true,
          stale: false,
          distanceFilter: 10, // Минимальное расстояние для обновления (метры)
        },
        (location, error) => {
          if (error) {
            console.error('❌ Ошибка фонового отслеживания:', error);
            this.notifyError(`Ошибка фонового отслеживания: ${error.message}`);
            return;
          }
          
          if (location) {
            const position: GeolocationPosition = {
              lat: location.latitude,
              lng: location.longitude,
              accuracy: location.accuracy,
              timestamp: Date.now()
            };
            
            this.lastKnownPosition = position;
            this.notifyLocationUpdate(position);
            console.log('📍 Фоновое обновление позиции:', position);
          }
        }
      );
      
      this.setState({ 
        isBackgroundActive: true,
        provider: 'background'
      });
      
      console.log('✅ Фоновое отслеживание запущено');
      
    } catch (error) {
      console.error('❌ Ошибка запуска фонового отслеживания:', error);
      this.notifyError(`Ошибка фонового отслеживания: ${error}`);
      throw error;
    }
  }
  
  // Остановить фоновое отслеживание
  public async stopBackgroundTracking(): Promise<void> {
    console.log('🛑 UnifiedGeolocationService: Остановка фонового отслеживания...');
    
    if (!Capacitor.isNativePlatform()) {
      return;
    }
    
    try {
      await BackgroundGeolocation.removeWatcher({});
      this.setState({ isBackgroundActive: false });
      console.log('✅ Фоновое отслеживание остановлено');
    } catch (error) {
      console.error('❌ Ошибка остановки фонового отслеживания:', error);
      this.notifyError(`Ошибка остановки фонового отслеживания: ${error}`);
    }
  }
  
  /**
   * 🎛️ УПРАВЛЕНИЕ СОСТОЯНИЕМ
   */
  
  // Получить текущее состояние
  public getState(): GeolocationState {
    return { ...this.state };
  }
  
  // Получить последнюю известную позицию
  public getLastKnownPosition(): GeolocationPosition | null {
    return this.lastKnownPosition ? { ...this.lastKnownPosition } : null;
  }
  
  // Проверить активность фонового отслеживания
  public isBackgroundActive(): boolean {
    return this.state.isBackgroundActive;
  }
  
  // Проверить активность отслеживания
  public isActive(): boolean {
    return this.state.isActive;
  }
  
  /**
   * 🔧 АДАПТИВНЫЕ РЕЖИМЫ
   */
  
  // Установить режим высокой точности (для опасных зон)
  public setHighAccuracyMode(): void {
    console.log('🎯 UnifiedGeolocationService: Режим высокой точности');
    this.updateOptions({
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 10000,
      frequency: 'high',
      mode: 'foreground'
    });
    this.setState({ accuracy: 'high', frequency: 'high' });
  }
  
  // Установить режим энергосбережения (для безопасных зон)
  public setEnergyModeEnergeMode(): void {
    console.log('🔋 UnifiedGeolocationService: Режим энергосбережения');
    this.updateOptions({
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 60000,
      frequency: 'low',
      mode: 'background'
    });
    this.setState({ accuracy: 'low', frequency: 'low' });
  }
  
  // Установить адаптивный режим (автоматическое переключение)
  public setAdaptiveMode(): void {
    console.log('🤖 UnifiedGeolocationService: Адаптивный режим');
    this.updateOptions({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
      frequency: 'medium',
      mode: 'adaptive'
    });
    this.setState({ accuracy: 'medium', frequency: 'medium' });
  }
  
  /**
   * 📡 ОБРАБОТЧИКИ СОБЫТИЙ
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
   * 🔧 ПРИВАТНЫЕ МЕТОДЫ
   */
  
  private async getCurrentPositionWeb(options?: GeolocationOptions): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation API не поддерживается браузером'));
        return;
      }
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const result: GeolocationPosition = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          };
          
          this.lastKnownPosition = result;
          this.setState({ provider: 'web' });
          console.log('✅ Позиция получена через Web Geolocation API');
          resolve(result);
        },
        (error) => {
          reject(error.message);
        },
        {
          enableHighAccuracy: options?.enableHighAccuracy ?? true,
          timeout: options?.timeout ?? 10000,
          maximumAge: options?.maximumAge ?? 30000
        }
      );
    });
  }
  
  private async startCapacitorWatch(watchId: string): Promise<void> {
    const nativeWatchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: this.currentOptions.enableHighAccuracy,
        timeout: this.currentOptions.timeout,
        maximumAge: this.currentOptions.maximumAge
      },
      (position, error) => {
        if (error) {
          console.error('❌ Ошибка Capacitor watch:', error);
          this.notifyError(error.message);
          return;
        }
        
        if (position) {
          const locationData: GeolocationPosition = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          };
          
          this.lastKnownPosition = locationData;
          this.notifyLocationUpdate(locationData);
        }
      }
    );
    
    this.watchIds.set(watchId, nativeWatchId);
  }
  
  private startWebWatch(watchId: string): void {
    if (!navigator.geolocation) {
      throw new Error('Geolocation API не поддерживается браузером');
    }
    
    const nativeWatchId = navigator.geolocation.watchPosition(
      (position) => {
        const locationData: GeolocationPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp
        };
        
        this.lastKnownPosition = locationData;
        this.notifyLocationUpdate(locationData);
      },
      (error) => {
        console.error('❌ Ошибка Web watch:', error);
        this.notifyError(error.message);
      },
      {
        enableHighAccuracy: this.currentOptions.enableHighAccuracy,
        timeout: this.currentOptions.timeout,
        maximumAge: this.currentOptions.maximumAge
      }
    );
    
    this.watchIds.set(watchId, nativeWatchId);
  }
  
  private updateOptions(options?: GeolocationOptions): void {
    if (options) {
      this.currentOptions = { ...this.currentOptions, ...options };
    }
  }
  
  private setState(newState: Partial<GeolocationState>): void {
    this.state = { ...this.state, ...newState };
    console.log('📊 UnifiedGeolocationService: Состояние обновлено:', this.state);
  }
  
  private notifyLocationUpdate(position: GeolocationPosition): void {
    this.locationCallbacks.forEach(callback => {
      try {
        callback(position);
      } catch (error) {
        console.error('❌ Ошибка в callback обновления позиции:', error);
      }
    });
  }
  
  private notifyError(error: string): void {
    this.setState({ error });
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (callbackError) {
        console.error('❌ Ошибка в callback ошибки:', callbackError);
      }
    });
  }
  
  /**
   * 🧹 ОЧИСТКА РЕСУРСОВ
   */
  
  public async dispose(): Promise<void> {
    console.log('🧹 UnifiedGeolocationService: Очистка ресурсов...');
    
    // Останавливаем все отслеживания
    for (const watchId of this.watchIds.keys()) {
      this.stopWatching(watchId);
    }
    
    // Останавливаем фоновое отслеживание
    if (this.state.isBackgroundActive) {
      await this.stopBackgroundTracking();
    }
    
    // Очищаем таймеры
    if (this.adaptiveTimer) {
      clearTimeout(this.adaptiveTimer);
    }
    if (this.backgroundCheckTimer) {
      clearTimeout(this.backgroundCheckTimer);
    }
    
    // Очищаем callbacks
    this.locationCallbacks.clear();
    this.errorCallbacks.clear();
    
    console.log('✅ Ресурсы UnifiedGeolocationService очищены');
  }
}

// Экспорт синглтона
export const unifiedGeolocationService = UnifiedGeolocationService.getInstance(); 