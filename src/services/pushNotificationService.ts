import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { Notification } from '@/types/notifications';
import { supabase } from '../integrations/supabase/client';
import { getCurrentUserId } from './authService';
import { AppInstallationDetector } from '@/utils/appInstallationDetector';

// Интерфейс для локальных уведомлений приложения
export interface LocalNotification {
  id: string;
  type: 'zone_entry' | 'incident' | 'friend_request' | 'community' | 'emergency' | 'traffic_alert';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
  timestamp: Date;
  actionRequired?: boolean;
  suggestedActions?: string[];
  aiConfidence?: number;
  trafficData?: {
    congestionLevel: string;
    estimatedDelay: number;
    distance: number;
    alternativeRoute?: boolean;
  };
}

export class PushNotificationService {
  private static instance: PushNotificationService;
  private isInitialized = false;
  private t: (key: string) => string = (key) => key;

  static getInstance(): PushNotificationService {
    if (!PushNotificationService.instance) {
      PushNotificationService.instance = new PushNotificationService();
    }
    return PushNotificationService.instance;
  }

  setTranslationFunction(translateFunction: (key: string) => string): void {
    this.t = translateFunction;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Проверяем что мы на нативной платформе
      if (!Capacitor.isNativePlatform()) {
        console.log('Push notifications not available in browser');
        this.isInitialized = true;
        return;
      }

      // Проверяем текущий статус разрешений БЕЗ запроса новых
      const permissionResult = await PushNotifications.checkPermissions();
      
      if (permissionResult.receive !== 'granted') {
        console.log('Push notifications not granted yet - waiting for user consent');
        return;
      }

      // Регистрируем для получения push-уведомлений только если разрешения уже есть
      await PushNotifications.register();

      // Обработчики событий
      PushNotifications.addListener('registration', async (token) => {
        console.log('Push registration success, token: ' + token.value);
        try {
          await this.saveFCMToken(token.value);
        } catch (error) {
          console.error('Ошибка при сохранении FCM токена:', error);
        }
      });

      PushNotifications.addListener('registrationError', (error) => {
        console.error('Error on registration: ' + JSON.stringify(error));
      });

      PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Push received: ' + JSON.stringify(notification));
        this.handleReceivedNotification(notification);
      });

      PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('Push action performed: ' + JSON.stringify(notification));
        this.handleNotificationAction(notification);
      });

      this.isInitialized = true;
      console.log('✅ PushNotificationService initialized successfully');
    } catch (error) {
      console.error('❌ Ошибка инициализации push-уведомлений:', error);
    }
  }

  // Новый метод для запроса разрешений и инициализации
  async requestPermissionsAndInitialize(): Promise<boolean> {
    try {
      if (!Capacitor.isNativePlatform()) {
        console.log('Push notifications not available in browser');
        return false;
      }

      // Check if we need to force new token due to reinstallation
      const detector = AppInstallationDetector.getInstance();
      const needsRegeneration = detector.needsTokenRegeneration();
      
      if (needsRegeneration) {
        console.log('🔄 Detected app reinstallation - will request new token');
      }

      // Запрашиваем разрешения
      console.log('🔐 Requesting push notification permissions...');
      const permissionResult = await PushNotifications.requestPermissions();
      
      if (permissionResult.receive !== 'granted') {
        console.warn('❌ Push notification permissions denied');
        return false;
      }

      console.log('✅ Push notification permissions granted');

      // КРИТИЧЕСКИ ВАЖНО: Настраиваем обработчики событий ДО регистрации
      if (!this.isInitialized) {
        console.log('🔧 Setting up push notification listeners...');
        
        // Обработчики событий
        PushNotifications.addListener('registration', async (token) => {
          console.log('🎫 Push registration success, token: ' + token.value);
          try {
            await this.saveFCMToken(token.value);
            console.log('✅ FCM token saved successfully during onboarding');
          } catch (error) {
            console.error('❌ Error saving FCM token during onboarding:', error);
          }
        });

        PushNotifications.addListener('registrationError', (error) => {
          console.error('❌ Push registration error:', JSON.stringify(error));
        });

        PushNotifications.addListener('pushNotificationReceived', (notification) => {
          console.log('📱 Push notification received:', notification);
          this.handleReceivedNotification(notification);
        });

        PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
          console.log('👆 Push notification action performed:', notification);
          this.handleNotificationAction(notification);
        });

        this.isInitialized = true;
        console.log('✅ Push notification listeners configured');
      }

      // После настройки обработчиков регистрируемся для получения токена
      console.log('📝 Registering for push notifications...');
      await PushNotifications.register();

      console.log('✅ Push notifications setup completed - waiting for token generation');
      return true;
    } catch (error) {
      console.error('❌ Error in requestPermissionsAndInitialize:', error);
      return false;
    }
  }

  // Метод для автоматической инициализации при входе в приложение
  async initializeOnUserLogin(): Promise<boolean> {
    try {
      if (this.isInitialized) return true;

      if (!Capacitor.isNativePlatform()) {
        console.log('Push notifications not available in browser');
        this.isInitialized = true;
        return false;
      }

      // Проверяем текущий статус разрешений
      const permissionResult = await PushNotifications.checkPermissions();
      
      if (permissionResult.receive !== 'granted') {
        console.log('Push notifications not granted yet - waiting for user consent');
        return false;
      }

      // Если разрешения есть, инициализируемся
      await this.initialize();
      
      // Также убеждаемся что токен зарегистрирован
      await PushNotifications.register();
      
      return true;
    } catch (error) {
      console.error('❌ Ошибка автоматической инициализации push-уведомлений:', error);
      return false;
    }
  }

  private async saveFCMToken(token: string): Promise<void> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ No user ID available for FCM token save');
        throw new Error('No user ID');
      }

      const deviceType = Capacitor.getPlatform();
      console.log(`💾 Saving FCM token for user ${userId} on ${deviceType} device...`);
      
      const detector = AppInstallationDetector.getInstance();
      
      // Check if we need to force token regeneration (after reinstall)
      const needsRegeneration = detector.needsTokenRegeneration();
      
      if (needsRegeneration) {
        console.log('🔄 Forcing token regeneration due to app reinstallation');
        // Clear the regeneration flag
        detector.clearTokenRegenerationFlag();
        
        // Deactivate ALL old tokens for this user and device
        console.log('🗑️ Deactivating all old tokens due to reinstallation...');
        await supabase
          .from('push_notification_tokens')
          .update({ is_active: false })
          .eq('user_id', userId)
          .eq('device_type', deviceType);
      } else {
        // Normal flow - check if token already exists
        console.log('🔍 Checking for existing active token...');
        const { data: existingTokens, error: checkError } = await supabase
          .from('push_notification_tokens')
          .select('id, fcm_token')
          .eq('user_id', userId)
          .eq('device_type', deviceType)
          .eq('fcm_token', token)
          .eq('is_active', true);

        if (checkError) {
          console.error('❌ Error checking existing tokens:', checkError);
          return;
        }

        if (existingTokens && existingTokens.length > 0) {
          console.log(`✅ ${deviceType} FCM token already registered and active`);
          // Save the token locally for comparison
          detector.saveCurrentToken(token);
          return;
        }
        
        console.log('🆕 No existing active token found, will create new one');
      }

      // Деактивируем старые токены для этого устройства
      console.log('🗑️ Deactivating old tokens for this device...');
      await supabase
        .from('push_notification_tokens')
        .update({ is_active: false })
        .eq('user_id', userId)
        .eq('device_type', deviceType)
        .eq('is_active', true);

      // Добавляем новый токен в правильную таблицу
      console.log('💾 Inserting new FCM token into database...');
      const { error: pushTokenError } = await supabase
        .from('push_notification_tokens')
        .insert({
          user_id: userId,
          fcm_token: token,
          device_type: deviceType,
          is_active: true
        });

      if (pushTokenError) {
        console.error('❌ Error inserting FCM token:', pushTokenError);
        throw pushTokenError;
      }

      // Save the token locally for future comparison
      detector.saveCurrentToken(token);
      
      console.log(`✅ FCM token saved successfully in database for ${deviceType} device`);
      console.log(`🎫 Token preview: ${token.substring(0, 20)}...`);
    } catch (error) {
      console.error('❌ Error saving FCM token:', error);
    }
  }

  private handleReceivedNotification(notification: any): void {
    // Обработка полученного уведомления
    console.log('📱 Notification received in foreground:', notification);
  }

  private handleNotificationAction(notification: any): void {
    // Обработка действий с уведомлением (нажатие, свайп и т.д.)
    console.log('👆 Notification action performed:', notification);
  }

  async sendLocalNotification(notification: LocalNotification): Promise<void> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // В мобильном приложении локальные уведомления не нужны,
      // так как push-уведомления обрабатываются системой
      console.log('📤 Local notification would be sent:', notification);
    } catch (error) {
      console.error('❌ Error sending local notification:', error);
    }
  }

  async sendPushNotification(
    userId: string, 
    title: string, 
    body: string, 
    data?: Record<string, any>,
    notificationType: string = 'general',
    priority: string = 'medium'
  ): Promise<void> {
    try {
      // Проверяем настройки пользователя
      const { data: shouldSend, error: settingsError } = await supabase
        .rpc('should_send_notification', {
          target_user_id: userId,
          notification_type: notificationType,
          notification_priority: priority
        });

      if (settingsError) throw settingsError;
      if (!shouldSend) {
        console.log('🔇 Notification blocked by user settings');
        return;
      }

      // Отправляем через Supabase Edge Function
      const { error } = await supabase.functions.invoke('send_danger_zone_push', {
        body: {
          user_id: userId,
          title,
          body,
          data: data || {},
          notification_type: notificationType,
          priority
        }
      });

      if (error) throw error;
      console.log('✅ Push notification sent successfully');
    } catch (error) {
      console.error('❌ Error sending push notification:', error);
    }
  }

  async sendDangerZoneAlert(
    userId: string,
    zoneName: string,
    tier: string,
    riskLevel: number
  ): Promise<void> {
    try {
      // Получаем текущий язык пользователя
      const { getCurrentLanguage } = await import('../i18n/utils/translations');
      const userLanguage = getCurrentLanguage();
      
      // Используем специальную Edge Function для опасных зон
      const { error } = await supabase.functions.invoke('send_danger_zone_push', {
        body: {
          user_id: userId,
          tier,
          zone_name: zoneName,
          risk_level: riskLevel,
          language: userLanguage // Добавляем язык пользователя
        }
      });

      if (error) throw error;
      console.log('✅ Danger zone push notification sent successfully');
    } catch (error) {
      console.error('❌ Error sending danger zone push notification:', error);
    }
  }

  private getDangerZoneTitle(tier: string, riskLevel: number): string {
    const emoji = riskLevel >= 4 ? '🚨' : riskLevel >= 3 ? '⚠️' : '⚡';
    switch (tier) {
      case 'approaching': return `${emoji} ${this.t('approachingDangerZone')}`;
      case 'closer': return `${emoji} ${this.t('gettingCloser')}`;
      case 'warning': return `${emoji} ${this.t('dangerZoneWarning')}`;
      case 'critical': return `🚨 ${this.t('criticalDangerZone')}`;
      case 'inside': return `🚨 ${this.t('insideDangerZone')}`;
      default: return `${emoji} ${this.t('dangerZoneAlert')}`;
    }
  }

  private getDangerZoneMessage(zoneName: string, tier: string, riskLevel: number): string {
    switch (tier) {
      case 'approaching':
        return this.t('approachingDangerZoneMessage').replace('{zone}', zoneName);
      case 'closer':
        return this.t('gettingCloserMessage').replace('{zone}', zoneName);
      case 'warning':
        return this.t('dangerZoneWarningMessage').replace('{zone}', zoneName);
      case 'critical':
        return this.t('criticalDangerZoneMessage').replace('{zone}', zoneName);
      case 'inside':
        return this.t('insideDangerZoneMessage').replace('{zone}', zoneName);
      default:
        return this.t('dangerZoneAlertMessage').replace('{zone}', zoneName);
    }
  }

  private getDangerZonePriority(riskLevel: number): string {
    if (riskLevel >= 4) return 'urgent';
    if (riskLevel >= 3) return 'high';
        return 'medium';
  }

  async updateNotificationSettings(settings: any): Promise<void> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) throw new Error('No user ID');

      const { error } = await supabase
        .from('notification_settings')
        .upsert({
          user_id: userId,
          ...settings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;
      console.log('✅ Notification settings updated');
    } catch (error) {
      console.error('❌ Error updating notification settings:', error);
    }
  }

  async getNotificationSettings(): Promise<any> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) throw new Error('No user ID');

      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        // Настройки не найдены, создаем дефолтные
        const defaultSettings = {
          user_id: userId,
          enabled: true,
          push_enabled: true,
          sound_enabled: true,
          vibration_enabled: true,
          danger_zone_alerts: true,
          incident_alerts: true,
          friend_requests: true,
          community_posts: true,
          emergency_broadcasts: true,
          traffic_alerts: false
        };

        const { data: newSettings, error: createError } = await supabase
          .from('notification_settings')
          .insert(defaultSettings)
          .select()
          .single();

        if (createError) throw createError;
        return newSettings;
      }

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('❌ Error getting notification settings:', error);
      return null;
    }
  }
}

// Экспортируем функции для обратной совместимости
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const service = PushNotificationService.getInstance();
    await service.initialize();
      return true;
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
}

export async function getFCMToken(): Promise<string | null> {
  // Эта функция теперь обрабатывается автоматически в initialize()
  console.log('FCM token will be handled automatically');
    return null;
}

export const uploadFCMTokenToSupabase = async (token: string): Promise<void> => {
  const service = PushNotificationService.getInstance();
  // Токен будет сохранен автоматически через saveFCMToken
  console.log('FCM token will be saved automatically');
};

// Функция для настройки обработчика foreground уведомлений
export const setupForegroundHandler = (callback: (message: any) => void): (() => void) => {
  if (!Capacitor.isNativePlatform()) {
    console.log('Foreground handler setup skipped on web platform');
    return () => {}; // Пустая функция для отписки
  }

  // Настраиваем обработчик для foreground уведомлений
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    console.log('Push notification received in foreground:', notification);
    callback(notification);
  });

  // Возвращаем функцию для отписки
  return () => {
    PushNotifications.removeAllListeners();
  };
};
