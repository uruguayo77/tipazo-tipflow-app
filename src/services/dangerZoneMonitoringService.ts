import { supabase } from '../integrations/supabase/client';
import { PushNotificationService, LocalNotification } from './pushNotificationService';
import { DangerZoneTranslations } from '../i18n/utils/translations';
import * as turf from '@turf/turf';
import { getCurrentUserId } from './authService';
import { getCurrentLanguage } from '../i18n/utils/translations';

interface Barrio {
  id: number;
  name: string;
  risk_level: number;
  geometry: any;
  is_danger_zone: boolean;
}

interface UserLocation {
  lat: number;
  lng: number;
}

// Новая система управления состоянием уведомлений
interface ZoneNotificationState {
  zoneId: string;
  lastNotificationTime: number;
  notificationCount: number;
  currentTier: 'safe' | 'nearby' | 'inside'; // Упрощенная система tier'ов
  resetTime: number; // Время когда нужно сбросить счетчик
  lastResetTime: number;
  lastStableDistance: number; // Для антидребезжания
  consecutiveSameStateCount: number; // Счетчик последовательных одинаковых состояний
}

// Константы для системы лимитирования уведомлений
const NOTIFICATION_LIMITS = {
  MAX_NOTIFICATIONS_PER_PERIOD: 3, // Максимум 3 уведомления за период
  RESET_PERIOD_MS: 15 * 60 * 1000, // 15 минут
  MIN_INTERVAL_MS: 5 * 60 * 1000,  // 5 минут между уведомлениями
  STABILITY_THRESHOLD: 50, // Минимальное изменение расстояния для нового уведомления (метры)
  MIN_CONSECUTIVE_STATES: 2, // Минимум состояний подряд для стабильности
} as const;

export class DangerZoneMonitoringService {
  private static instance: DangerZoneMonitoringService;
  private pushService: PushNotificationService;
  private barrios: Barrio[] = [];
  private lastUserLocation: UserLocation | null = null;
  private proximityThreshold = 1000; // метров - порог приближения к зоне
  private isMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  
  // Новая унифицированная система управления состоянием зон
  private zoneStates: Map<string, ZoneNotificationState> = new Map();

  private constructor() {
    this.pushService = PushNotificationService.getInstance();
    this.loadBarrios();
  }

  public static getInstance(): DangerZoneMonitoringService {
    if (!DangerZoneMonitoringService.instance) {
      DangerZoneMonitoringService.instance = new DangerZoneMonitoringService();
    }
    return DangerZoneMonitoringService.instance;
  }

  // Загружаем список баррио (районов) из базы данных
  private async loadBarrios(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('barrios')
        .select('id, name, risk_level, geometry, is_danger_zone')
        .eq('is_danger_zone', true);

      if (error) {
        console.error('❌ Error loading barrios:', error);
        return;
      }

      if (data) {
        this.barrios = data;
        console.log(`🗺️ Loaded ${this.barrios.length} danger zones for monitoring`);
      }
    } catch (error) {
      console.error('❌ Exception loading barrios:', error);
    }
  }

  // ==================== НОВАЯ СИСТЕМА УПРАВЛЕНИЯ СОСТОЯНИЕМ ====================
  
  /**
   * Получает или создает состояние для указанной зоны
   */
  private getOrCreateZoneState(zoneId: string): ZoneNotificationState {
    if (!this.zoneStates.has(zoneId)) {
      const now = Date.now();
      this.zoneStates.set(zoneId, {
        zoneId,
        lastNotificationTime: 0,
        notificationCount: 0,
        currentTier: 'safe',
        resetTime: now + NOTIFICATION_LIMITS.RESET_PERIOD_MS,
        lastResetTime: now,
        lastStableDistance: -1,
        consecutiveSameStateCount: 0
      });
    }
    return this.zoneStates.get(zoneId)!;
  }

  /**
   * Проверяет можно ли отправить уведомление для зоны с учетом всех лимитов
   */
  private canSendNotification(zoneId: string, newTier: 'safe' | 'nearby' | 'inside', distance: number): boolean {
    const state = this.getOrCreateZoneState(zoneId);
    const now = Date.now();

    // Сброс счетчика если прошло 15 минут
    if (now >= state.resetTime) {
      state.notificationCount = 0;
      state.lastResetTime = now;
      state.resetTime = now + NOTIFICATION_LIMITS.RESET_PERIOD_MS;
      console.log(`🔄 Reset notification counter for zone ${zoneId}`);
    }

    // Проверка лимита уведомлений за период
    if (state.notificationCount >= NOTIFICATION_LIMITS.MAX_NOTIFICATIONS_PER_PERIOD) {
      console.log(`🚫 Notification limit reached for zone ${zoneId} (${state.notificationCount}/${NOTIFICATION_LIMITS.MAX_NOTIFICATIONS_PER_PERIOD})`);
      return false;
    }

    // Проверка минимального интервала между уведомлениями
    if (now - state.lastNotificationTime < NOTIFICATION_LIMITS.MIN_INTERVAL_MS) {
      console.log(`⏰ Too soon for next notification for zone ${zoneId} (${Math.round((now - state.lastNotificationTime) / 1000)}s < ${NOTIFICATION_LIMITS.MIN_INTERVAL_MS / 1000}s)`);
      return false;
    }

    // Проверка стабильности изменения tier'а (антидребезжание)
    if (newTier === state.currentTier) {
      state.consecutiveSameStateCount++;
      return false; // Тот же tier, не отправляем уведомление
    }

    // Проверка стабильности расстояния для предотвращения "дрожания"
    if (state.lastStableDistance !== -1 && 
        Math.abs(distance - state.lastStableDistance) < NOTIFICATION_LIMITS.STABILITY_THRESHOLD &&
        newTier !== 'inside' && state.currentTier !== 'inside') {
      console.log(`📏 Distance change too small for zone ${zoneId}: ${Math.abs(distance - state.lastStableDistance)}m < ${NOTIFICATION_LIMITS.STABILITY_THRESHOLD}m`);
      return false;
    }

    // Требуем минимум последовательных состояний для стабильности (кроме входа/выхода из зоны)
    if (newTier !== 'inside' && state.currentTier !== 'inside' && state.consecutiveSameStateCount < NOTIFICATION_LIMITS.MIN_CONSECUTIVE_STATES) {
      console.log(`⚖️ Need more consecutive states for stability: ${state.consecutiveSameStateCount} < ${NOTIFICATION_LIMITS.MIN_CONSECUTIVE_STATES}`);
      return false;
    }

    return true;
  }

  /**
   * Определяет tier на основе расстояния и факта нахождения внутри
   */
  private determineTier(distance: number, isInside: boolean): 'safe' | 'nearby' | 'inside' {
    if (isInside) {
      return 'inside';
    }
    
    if (distance <= this.proximityThreshold) {
      return 'nearby';
    }
    
    return 'safe';
  }

  /**
   * Обновляет состояние зоны после отправки уведомления
   */
  private updateZoneStateAfterNotification(zoneId: string, newTier: 'safe' | 'nearby' | 'inside', distance: number): void {
    const state = this.getOrCreateZoneState(zoneId);
    const now = Date.now();

    state.lastNotificationTime = now;
    state.notificationCount++;
    state.currentTier = newTier;
    state.lastStableDistance = distance;
    state.consecutiveSameStateCount = 1; // Сброс счетчика после отправки уведомления

    console.log(`✅ Updated zone ${zoneId} state: tier=${newTier}, count=${state.notificationCount}/${NOTIFICATION_LIMITS.MAX_NOTIFICATIONS_PER_PERIOD}, distance=${distance}m`);
  }

  // ==================== КОНЕЦ СИСТЕМЫ УПРАВЛЕНИЯ СОСТОЯНИЕМ ====================

  // Запускаем мониторинг пользователя
  public startMonitoring(userLocation: UserLocation): void {
    // Проверяем что координаты пользователя существуют
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      console.warn('⚠️ Cannot start monitoring: UserLocation is invalid or missing coordinates:', userLocation);
      return;
    }

    this.lastUserLocation = userLocation;
    this.isMonitoring = true;
    
    // Сразу проверяем текущую позицию
    this.checkProximityToBarrios(userLocation);
    
    // Запускаем периодическую проверку каждые 10 секунд
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    this.monitoringInterval = setInterval(() => {
      if (this.lastUserLocation) {
        this.checkProximityToBarrios(this.lastUserLocation);
      }
    }, 10000); // 10 секунд

    console.log('🔍 Danger zone monitoring started');
  }

  // Останавливаем мониторинг
  public stopMonitoring(): void {
    this.isMonitoring = false;
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    console.log('⏹️ Danger zone monitoring stopped');
  }

  // Обновляем позицию пользователя
  public updateUserLocation(userLocation: UserLocation): void {
    // Проверяем что координаты пользователя существуют
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      console.warn('⚠️ Cannot update location: UserLocation is invalid or missing coordinates:', userLocation);
      return;
    }

    this.lastUserLocation = userLocation;
    if (this.isMonitoring) {
      this.checkProximityToBarrios(userLocation);
    }
  }

  // Проверяем близость к опасным районам (НОВАЯ ЛОГИКА)
  private async checkProximityToBarrios(userLocation: UserLocation): Promise<void> {
    // Проверяем что координаты пользователя существуют
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      console.warn('⚠️ Cannot check proximity: UserLocation is invalid or missing coordinates:', userLocation);
      return;
    }

    console.log('🔍 DangerZoneMonitoring: Проверяем близость к опасным зонам...', {
      userLocation,
      barriosCount: this.barrios.length,
      isMonitoring: this.isMonitoring
    });
    
    for (const barrio of this.barrios) {
      try {
        const { isNear, distance, isInside } = await this.checkDistanceToBarrio(userLocation, barrio);
        const zoneId = `${barrio.id}`;
        const newTier = this.determineTier(distance, isInside);
        
        console.log(`🔍 Zone ${barrio.name || `Zona #${barrio.id}`}: distance=${distance}m, isInside=${isInside}, tier=${newTier}`);
        
        // Проверяем можно ли отправить уведомление с учетом всех лимитов
        if (this.canSendNotification(zoneId, newTier, distance)) {
          if (newTier === 'inside') {
            await this.sendUnifiedNotification(barrio, userLocation, true);
            this.updateZoneStateAfterNotification(zoneId, newTier, distance);
          } else if (newTier === 'nearby') {
            await this.sendUnifiedNotification(barrio, userLocation, false);
            this.updateZoneStateAfterNotification(zoneId, newTier, distance);
          } else if (newTier === 'safe') {
            // Проверяем был ли пользователь в зоне риска перед этим
            const state = this.getOrCreateZoneState(zoneId);
            if (state.currentTier === 'inside' || state.currentTier === 'nearby') {
              await this.sendExitNotification(barrio, userLocation);
              this.updateZoneStateAfterNotification(zoneId, newTier, distance);
            }
          }
        } else {
          // Обновляем состояние даже если уведомление не отправляем (для счетчиков стабильности)
          const state = this.getOrCreateZoneState(zoneId);
          if (newTier === state.currentTier) {
            state.consecutiveSameStateCount++;
          } else {
            state.consecutiveSameStateCount = 1;
            state.currentTier = newTier;
            state.lastStableDistance = distance;
          }
        }
        
      } catch (error) {
        console.error(`❌ Error checking distance to barrio ${barrio.name || barrio.id}:`, error);
      }
    }
  }

  // Проверяем расстояние до конкретного баррио
  private async checkDistanceToBarrio(
    userLocation: UserLocation, 
    barrio: Barrio
  ): Promise<{ isNear: boolean; distance: number; isInside: boolean }> {
    // Проверяем что координаты пользователя существуют
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      console.warn('⚠️ UserLocation is invalid or missing coordinates:', userLocation);
      return { isNear: false, distance: 0, isInside: false };
    }

    try {
      // Пытаемся использовать SQL функцию для точного расчета
      const { data, error } = await supabase.rpc('check_point_proximity_to_barrio', {
        user_lat: userLocation.lat,
        user_lng: userLocation.lng,
        barrio_id: barrio.id,
        proximity_threshold: this.proximityThreshold
      });

      if (error) {
        console.warn(`⚠️ SQL function failed for barrio ${barrio.name}, using fallback:`, error);
        return this.calculateSimpleDistance(userLocation, barrio);
      }

      if (data) {
        // RPC функция возвращает объект напрямую, не массив
        const result = Array.isArray(data) ? data[0] : data;
        console.log(`🔍 RPC result for barrio ${barrio.id}:`, result);
        return {
          isNear: result.is_near || result.is_inside,
          distance: Math.round(result.distance || 0),
          isInside: result.is_inside || false
        };
      }

      return this.calculateSimpleDistance(userLocation, barrio);
    } catch (error) {
      console.warn(`⚠️ Exception in distance calculation for barrio ${barrio.name}:`, error);
      return this.calculateSimpleDistance(userLocation, barrio);
    }
  }

  // Простой расчет расстояния как fallback
  private calculateSimpleDistance(
    userLocation: UserLocation, 
    barrio: Barrio
  ): { isNear: boolean; distance: number; isInside: boolean } {
    // Проверяем что координаты пользователя существуют
    if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
      console.warn('⚠️ UserLocation is invalid or missing coordinates:', userLocation);
      return { isNear: false, distance: 0, isInside: false };
    }

    if (!barrio.geometry?.coordinates) {
      console.warn('⚠️ Barrio geometry is missing:', barrio.id);
      return { isNear: false, distance: 0, isInside: false };
    }

    try {
      const userPoint = turf.point([userLocation.lng, userLocation.lat]);
      const barrioPolygon = turf.polygon(barrio.geometry.coordinates);

      const isInside = turf.booleanPointInPolygon(userPoint, barrioPolygon);
      let distance = 0;

      if (!isInside) {
        // Получаем все линии полигона
        const polygonLine = turf.polygonToLine(barrioPolygon);
        distance = turf.pointToLineDistance(userPoint, polygonLine, { units: 'meters' });
      }

      const isNear = isInside || distance <= 1000; // Use 1000m as max for tiers

      return {
        isNear,
        distance: Math.round(distance),
        isInside
      };
    } catch (error) {
      console.error('❌ Error in calculateSimpleDistance:', error);
      return { isNear: false, distance: 0, isInside: false };
    }
  }

  // Получаем границы зоны
  private getZoneBounds(geometry: any): { north: number; south: number; east: number; west: number } {
    if (!geometry || !geometry.coordinates || !geometry.coordinates[0]) {
      return { north: 0, south: 0, east: 0, west: 0 };
    }

    const coords = geometry.coordinates[0];
    let north = -90, south = 90, east = -180, west = 180;

    coords.forEach((coord: [number, number]) => {
      const [lng, lat] = coord;
      if (lat > north) north = lat;
      if (lat < south) south = lat;
      if (lng > east) east = lng;
      if (lng < west) west = lng;
    });

    return { north, south, east, west };
  }

  // Calculate distance using Haversine formula
  private haversineDistance(pos1: UserLocation, pos2: UserLocation): number {
    const R = 6371e3; // Earth radius in meters
    const lat1 = pos1.lat * Math.PI/180;
    const lat2 = pos2.lat * Math.PI/180;
    const deltaLat = (pos2.lat - pos1.lat) * Math.PI/180;
    const deltaLng = (pos2.lng - pos1.lng) * Math.PI/180;

    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  // Отправляем уведомление о входе в опасный район
  private async sendZoneEntryNotification(barrio: Barrio, userLocation: UserLocation, distance: number): Promise<void> {
    const zoneName = barrio.name || `Zona de Riesgo #${barrio.id}`;
    
    const notification: LocalNotification = {
      id: `barrio_entry_${barrio.id}`,
      type: 'zone_entry',
      title: DangerZoneTranslations.getEntryTitle(barrio.risk_level),
      message: DangerZoneTranslations.getEntryMessage(zoneName),
      priority: this.getPriorityByRisk(barrio.risk_level),
      location: {
        lat: userLocation.lat,
        lng: userLocation.lng,
        address: zoneName
      },
      timestamp: new Date(),
      actionRequired: barrio.risk_level >= 4,
      suggestedActions: this.getSuggestedActionsByRisk(barrio.risk_level, true),
      aiConfidence: 0.95
    };

    console.log(`🚨 Sending barrio entry notification for ${zoneName} (risk: ${barrio.risk_level})`);
    await this.pushService.sendLocalNotification(notification);
  }

  // Отправляем уведомление о приближении к опасному району
  private async sendProximityNotification(barrio: Barrio, userLocation: UserLocation, distance: number): Promise<void> {
    const zoneName = barrio.name || `Zona de Riesgo #${barrio.id}`;
    
    const notification: LocalNotification = {
      id: `barrio_proximity_${barrio.id}`,
      type: 'zone_entry',
      title: DangerZoneTranslations.getProximityTitle(barrio.risk_level),
      message: DangerZoneTranslations.getProximityMessage(zoneName, distance),
      priority: this.getPriorityByRisk(barrio.risk_level),
      location: {
        lat: userLocation.lat,
        lng: userLocation.lng,
        address: DangerZoneTranslations.getNearByText(zoneName)
      },
      timestamp: new Date(),
      actionRequired: barrio.risk_level >= 4,
      suggestedActions: this.getSuggestedActionsByRisk(barrio.risk_level, false),
      aiConfidence: 0.90
    };

    console.log(`⚠️ Sending proximity notification for ${zoneName} (${distance}m, risk: ${barrio.risk_level})`);
    await this.pushService.sendLocalNotification(notification);
  }

  // Отправляем уведомление о выходе из опасного района
  private async sendExitNotification(barrio: Barrio, userLocation: UserLocation): Promise<void> {
    const notification: LocalNotification = {
      id: `barrio_exit_${barrio.id}`,
      type: 'zone_entry', // Используем существующий тип для консистентности
      title: DangerZoneTranslations.getExitTitle(),
      message: DangerZoneTranslations.getExitMessage(),
      priority: 'low', // Выход - обычное событие
      location: {
        lat: userLocation.lat,
        lng: userLocation.lng,
        address: 'Left danger zone' // Упрощенное название
      },
      timestamp: new Date(),
      actionRequired: false,
      suggestedActions: [],
      aiConfidence: 0.85
    };

    console.log(`🚪 Sending exit notification for zone ${barrio.id}`);
    await this.pushService.sendLocalNotification(notification);
  }

  // ==================== НОВАЯ УНИФИЦИРОВАННАЯ СИСТЕМА УВЕДОМЛЕНИЙ ====================
  
  /**
   * Отправляет унифицированное уведомление (nearby или inside) с правильными текстами
   */
  private async sendUnifiedNotification(barrio: Barrio, userLocation: UserLocation, isInside: boolean): Promise<void> {
    const currentLanguage = getCurrentLanguage();
    
    // Получаем унифицированные тексты в зависимости от состояния
    const notificationTexts = this.getUnifiedNotificationTexts(isInside, currentLanguage);
    
    const notification: LocalNotification = {
      id: `unified_${isInside ? 'inside' : 'nearby'}_${barrio.id}`,
      type: 'zone_entry',
      title: notificationTexts.title,
      message: notificationTexts.message,
      priority: this.getPriorityByRisk(barrio.risk_level),
      location: {
        lat: userLocation.lat,
        lng: userLocation.lng,
        address: isInside ? 'Inside danger zone' : 'Near danger zone' // Не показываем сырые названия
      },
      timestamp: new Date(),
      actionRequired: isInside || barrio.risk_level >= 4, // Более осторожно для внутри зон
      suggestedActions: [], // Убираем сложные действия, фокус на открытие карты
      aiConfidence: 0.95
    };

    console.log(`🚨 Sending unified ${isInside ? 'INSIDE' : 'NEARBY'} notification for zone ${barrio.id} (risk: ${barrio.risk_level})`);
    await this.pushService.sendLocalNotification(notification);
    
    // Также отправляем push-уведомление если пользователь авторизован
    const userId = await getCurrentUserId();
    if (userId) {
      await this.pushService.sendDangerZoneAlert(
        userId, 
        isInside ? 'Inside danger zone' : 'Near danger zone', // Унифицированные названия
        isInside ? 'TIER_1' : 'TIER_2', 
        barrio.risk_level
      );
    }
  }

  /**
   * Получает унифицированные тексты уведомлений в зависимости от языка и состояния
   */
  private getUnifiedNotificationTexts(isInside: boolean, language: string): { title: string; message: string } {
    if (isInside) {
      // Используем новые унифицированные методы для состояния "внутри зоны"
      return {
        title: DangerZoneTranslations.getInsideTitle(),
        message: DangerZoneTranslations.getInsideMessage()
      };
    } else {
      // Используем новые унифицированные методы для состояния "рядом с зоной"
      return {
        title: DangerZoneTranslations.getNearTitle(),
        message: DangerZoneTranslations.getNearMessage()
      };
    }
  }

  // ==================== КОНЕЦ УНИФИЦИРОВАННОЙ СИСТЕМЫ УВЕДОМЛЕНИЙ ====================

  // Получаем приоритет уведомления в зависимости от уровня риска
  private getPriorityByRisk(riskLevel: number): 'low' | 'medium' | 'high' | 'urgent' {
    switch (riskLevel) {
      case 5:
        return 'urgent';
      case 4:
        return 'high';
      case 3:
        return 'medium';
      default:
        return 'low';
    }
  }

  // Получаем рекомендуемые действия в зависимости от уровня риска
  private getSuggestedActionsByRisk(riskLevel: number, isInside: boolean): string[] {
    const baseActions = DangerZoneTranslations.getBasicActions();

    if (riskLevel >= 4) {
      const highRiskActions = DangerZoneTranslations.getHighRiskActions(isInside);
      return [...highRiskActions, ...baseActions];
    }

    if (riskLevel === 3) {
      const moderateActions = DangerZoneTranslations.getModerateActions();
      return [...moderateActions, ...baseActions];
    }

    return baseActions;
  }

  // ==================== УДАЛЕННЫЕ СТАРЫЕ МЕТОДЫ TIER СИСТЕМЫ ====================
  // Старые методы getTier() и isMoreDangerous() удалены - заменены на determineTier() 
  // и новую систему управления состоянием

  // ==================== УДАЛЕННЫЕ СТАРЫЕ МЕТОДЫ УВЕДОМЛЕНИЙ ====================
  // Старые методы sendTierNotification() и sendExitNotification() удалены
  // Заменены на единый sendUnifiedNotification() с упрощенной логикой

  // Настройка порога приближения
  public setProximityThreshold(meters: number): void {
    this.proximityThreshold = Math.max(50, Math.min(10000, meters)); // От 50м до 10км
    console.log(`🎯 Proximity threshold set to ${this.proximityThreshold}m`);
  }

  // Получение текущего порога
  public getProximityThreshold(): number {
    return this.proximityThreshold;
  }

  // Получение статуса мониторинга
  public isCurrentlyMonitoring(): boolean {
    return this.isMonitoring;
  }

  // Очистка кэша уведомлений (для тестирования) - ОБНОВЛЕНО для новой системы
  public clearNotificationCache(): void {
    this.zoneStates.clear();
    console.log('🧹 Zone notification states cleared');
  }

  // Получение статистики по зонам (для отладки)
  public getZoneStatesInfo(): string[] {
    const info: string[] = [];
    this.zoneStates.forEach((state, zoneId) => {
      info.push(`Zone ${zoneId}: ${state.currentTier}, notifications: ${state.notificationCount}/${NOTIFICATION_LIMITS.MAX_NOTIFICATIONS_PER_PERIOD}, last: ${new Date(state.lastNotificationTime).toLocaleTimeString()}`);
    });
    return info;
  }

  // Принудительный сброс лимитов для зоны (для тестирования)
  public resetZoneLimits(zoneId: string): void {
    const state = this.zoneStates.get(zoneId);
    if (state) {
      const now = Date.now();
      state.notificationCount = 0;
      state.lastResetTime = now;
      state.resetTime = now + NOTIFICATION_LIMITS.RESET_PERIOD_MS;
      console.log(`🔄 Limits reset for zone ${zoneId}`);
    }
  }

  // Устанавливаем push-сервис
  public setPushService(pushService: PushNotificationService): void {
    this.pushService = pushService;
  }

  // Получаем push-сервис
  public getPushService(): PushNotificationService {
    return this.pushService;
  }
} 