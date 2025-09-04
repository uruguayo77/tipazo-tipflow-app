import { supabase } from '../integrations/supabase/client';
import { getCurrentUserId } from './authService';
import { PushNotificationService } from './pushNotificationService';

// Проверяем, работаем ли мы в Capacitor (мобильное приложение)
const isCapacitor = () => {
  const hasCapacitor = (window as any).Capacitor !== undefined;
  const isNative = hasCapacitor && (window as any).Capacitor.isNativePlatform && (window as any).Capacitor.isNativePlatform();
  
  console.log('🔍 Platform detection:', {
    hasCapacitor,
    isNative,
    userAgent: navigator.userAgent,
    platform: navigator.platform
  });
  
  return hasCapacitor && isNative;
};

// Функция для получения FCM токена из мобильного устройства (Android)
export async function getAndroidFCMToken(): Promise<string | null> {
  try {
    console.log('📱 Getting Android FCM token...');
    
    if (!isCapacitor()) {
      console.log('❌ Not running in Capacitor environment');
      return null;
    }

    // Импортируем Capacitor Push Notifications
    const { PushNotifications } = await import('@capacitor/push-notifications');
    
    // Запрашиваем разрешение
    console.log('🔐 Requesting push notification permission...');
    const permResult = await PushNotifications.requestPermissions();
    
    if (permResult.receive !== 'granted') {
      console.log('❌ Push notification permission denied');
      return null;
    }

    console.log('✅ Push notification permission granted');

    // Регистрируемся для push уведомлений
    await PushNotifications.register();

    // Получаем токен
    return new Promise(async (resolve) => {
      let resolved = false;
      
      const registrationListener = await PushNotifications.addListener('registration', (token) => {
        if (!resolved) {
          resolved = true;
          console.log('✅ Android FCM token obtained:', token.value);
          // Очищаем слушатели
          registrationListener.remove();
          errorListener.remove();
          resolve(token.value);
        }
      });

      const errorListener = await PushNotifications.addListener('registrationError', (error) => {
        if (!resolved) {
          resolved = true;
          console.error('❌ Android FCM registration error:', error);
          // Очищаем слушатели
          registrationListener.remove();
          errorListener.remove();
          resolve(null);
        }
      });

      // Таймаут на случай, если токен не придёт
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          console.log('⏰ Android FCM token timeout');
          // Очищаем слушатели
          registrationListener.remove();
          errorListener.remove();
          resolve(null);
        }
      }, 10000);
    });

  } catch (error) {
    console.error('❌ Error getting Android FCM token:', error);
    return null;
  }
}

// Функция для получения FCM токена из веб-браузера
export async function getWebFCMToken(): Promise<string | null> {
  try {
    console.log('🔔 Starting web FCM token retrieval...');
    
    // Проверяем, поддерживает ли браузер уведомления
    if (!('Notification' in window)) {
      console.log('❌ This browser does not support notifications');
      return null;
    }

    console.log('✅ Browser supports notifications');

    // Запрашиваем разрешение на уведомления
    const permission = await Notification.requestPermission();
    console.log('🔐 Notification permission:', permission);
    
    if (permission !== 'granted') {
      console.log('❌ Notification permission denied');
      return null;
    }

    console.log('✅ Notification permission granted');

    // Проверяем, доступен ли Service Worker
    if (!('serviceWorker' in navigator)) {
      console.log('❌ Service Worker not supported');
      return null;
    }

    console.log('✅ Service Worker supported');

    // Импортируем Firebase Messaging
    console.log('📦 Importing Firebase modules...');
    const { getMessaging, getToken } = await import('firebase/messaging');
    const { initializeApp } = await import('firebase/app');

    console.log('✅ Firebase modules imported');

    // Конфигурация Firebase для веб-приложения
    const firebaseConfig = {
      apiKey: "AIzaSyDzhARcf5psBIWRGarOOTRk2bMqrj2qyig",
      authDomain: "radar-31017.firebaseapp.com",
      projectId: "radar-31017",
      storageBucket: "radar-31017.firebasestorage.app",
      messagingSenderId: "210340122791",
      appId: "1:210340122791:web:d799a0ad5ea61ff2b88b82",
      measurementId: "G-108PC3R7LG"
    };

    // Инициализируем Firebase
    console.log('🔥 Initializing Firebase...');
    const app = initializeApp(firebaseConfig);
    const messaging = getMessaging(app);

    console.log('✅ Firebase initialized');

    // Получаем FCM токен
    console.log('🎫 Getting FCM token...');
    const token = await getToken(messaging, {
      vapidKey: "BCC3peAm5wD42b9gy7WlU-iNSf2XLXcKW9yPGZtJMiXoRUsMjRQSlWEyR9iy1ILIlPUXeTnu2w8k8P1OrN4IR7g"
    });

    if (token) {
      console.log('✅ Web FCM token obtained:', token);
      return token;
    } else {
      console.log('❌ No web FCM token available');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting web FCM token:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      stack: error.stack
    });
    return null;
  }
}

// Универсальная функция для получения FCM токена
export async function getFCMToken(): Promise<string | null> {
  if (isCapacitor()) {
    console.log('📱 Running in mobile app - getting Android FCM token');
    return await getAndroidFCMToken();
  } else {
    console.log('🌐 Running in web browser - getting web FCM token');
    return await getWebFCMToken();
  }
}

// Функция для регистрации FCM токена в базе данных
export async function registerFCMToken(token: string): Promise<boolean> {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      console.error('User not authenticated');
      return false;
    }

    const deviceType = isCapacitor() ? 'android' : 'web';
    console.log(`📝 Registering ${deviceType} FCM token...`);

    // Проверяем, не существует ли уже такой же активный токен
    const { data: existingTokens, error: checkError } = await supabase
      .from('push_notification_tokens')
      .select('id, fcm_token')
      .eq('user_id', userId)
      .eq('device_type', deviceType)
      .eq('fcm_token', token)
      .eq('is_active', true);

    if (checkError) {
      console.error('Error checking existing tokens:', checkError);
      return false;
    }

    if (existingTokens && existingTokens.length > 0) {
      console.log(`✅ ${deviceType} FCM token already registered and active`);
      return true;
    }

    // Деактивируем старые токены для этого устройства
    await supabase
      .from('push_notification_tokens')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('device_type', deviceType)
      .eq('is_active', true);

    // Добавляем новый токен
    const { error } = await supabase
      .from('push_notification_tokens')
      .insert({
        user_id: userId,
        fcm_token: token,
        device_type: deviceType,
        is_active: true
      });

    if (error) {
      console.error('Error registering FCM token:', error);
      return false;
    }

    console.log(`✅ ${deviceType} FCM token registered successfully`);
    return true;
  } catch (error) {
    console.error('Error registering FCM token:', error);
    return false;
  }
}

// Функция для получения и регистрации FCM токена БЕЗ отправки тестового уведомления
export async function generateTokenOnly(): Promise<string | null> {
  try {
    const platform = isCapacitor() ? 'Android App' : 'Web Browser';
    console.log(`🔐 Generating FCM token for ${platform} (onboarding)...`);
    
    // Получаем FCM токен
    const token = await getFCMToken();
    if (!token) {
      console.error('❌ Failed to get FCM token during onboarding');
      return null;
    }

    console.log('🎫 FCM token obtained during onboarding:', token.substring(0, 20) + '...');

    // Регистрируем токен в базе данных
    const registered = await registerFCMToken(token);
    if (!registered) {
      console.error('❌ Failed to register FCM token during onboarding');
      return null;
    }

    console.log('✅ FCM token generated and registered successfully during onboarding');
    return token;
  } catch (error) {
    console.error('❌ Error generating FCM token during onboarding:', error);
    return null;
  }
}

// Функция для получения и регистрации FCM токена
export async function setupPushNotifications(): Promise<string | null> {
  try {
    const platform = isCapacitor() ? 'Android App' : 'Web Browser';
    console.log(`🔔 Setting up push notifications for ${platform}...`);
    
    // Получаем FCM токен
    const token = await getFCMToken();
    if (!token) {
      console.error('❌ Failed to get FCM token');
      return null;
    }

    // Регистрируем токен в базе данных
    const registered = await registerFCMToken(token);
    if (!registered) {
      console.error('❌ Failed to register FCM token');
      return null;
    }

    console.log('✅ Push notifications setup completed');
    console.log('FCM Token:', token);
    return token;
  } catch (error) {
    console.error('❌ Error setting up push notifications:', error);
    return null;
  }
}

// Функция для тестирования push уведомлений
export async function testPushNotifications(): Promise<void> {
  try {
    const platform = isCapacitor() ? 'Android App' : 'Web Browser';
    console.log(`🧪 Testing push notifications for ${platform}...`);
    
    // Получаем user ID
    const userId = await getCurrentUserId();
    if (!userId) {
      console.error('❌ User not authenticated');
      return;
    }

    console.log('👤 User ID:', userId);

    // Проверяем FCM токен в базе данных
    const deviceType = isCapacitor() ? 'android' : 'web';
    const { data: tokens, error } = await supabase
      .from('push_notification_tokens')
      .select('fcm_token, device_type, is_active, created_at')
      .eq('user_id', userId)
      .eq('device_type', deviceType)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('❌ Error fetching FCM token:', error);
      return;
    }

    if (!tokens || tokens.length === 0) {
      console.log(`❌ No ${deviceType} FCM token found. Setting up push notifications...`);
      const token = await setupPushNotifications();
      if (!token) {
        console.error('❌ Failed to setup push notifications');
        return;
      }
    } else {
      console.log(`✅ ${deviceType} FCM token found:`, tokens[0].fcm_token.substring(0, 20) + '...');
    }

    // Тестируем отправку через Edge Function
    console.log('📤 Testing Edge Function...');
    
    const testData = {
      user_id: userId,
      tier: 'TIER_1',
      zone_name: 'Test Danger Zone',
      risk_level: 8
    };

    // Получаем текущую сессию для авторизации
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.error('❌ No active session found');
      return;
    }

    const response = await supabase.functions.invoke('send_danger_zone_push', {
      body: testData,
      headers: {
        'Authorization': `Bearer ${session.access_token}`
      }
    });

    if (response.error) {
      console.error('❌ Failed to send push notification');
      console.error('Error:', response.error);
    } else {
      console.log('✅ Push notification sent successfully!');
      console.log('Response:', response.data);
    }

  } catch (error) {
    console.error('❌ Error testing push notifications:', error);
  }
}

// Экспортируем функции для использования в консоли
(window as any).setupPushNotifications = setupPushNotifications;
(window as any).testPushNotifications = testPushNotifications;
(window as any).getFCMToken = getFCMToken;
(window as any).registerFCMToken = registerFCMToken;
(window as any).generateTokenOnly = generateTokenOnly;

export class TestPushNotifications {
  private pushService = PushNotificationService.getInstance();

  // Тест 1: Проверка FCM токена
  async testFCMTokenStorage(): Promise<boolean> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ No user ID found');
        return false;
      }

      const deviceType = isCapacitor() ? 'android' : 'web';
      const { data, error } = await supabase
        .from('push_notification_tokens')
        .select('*')
        .eq('user_id', userId)
        .eq('device_type', deviceType)
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('❌ Error checking FCM token:', error);
        return false;
      }

      if (!data || data.length === 0) {
        console.warn('⚠️ No active FCM token found for user');
        return false;
      }

      const token = data[0]; // Берем первый (самый новый) токен
      console.log('✅ FCM token found:', {
        token: token.fcm_token.substring(0, 20) + '...',
        device_type: token.device_type,
        is_active: token.is_active,
        updated_at: token.updated_at
      });

      return true;
    } catch (error) {
      console.error('❌ Error in FCM token test:', error);
      return false;
    }
  }

  // Тест 2: Простое push-уведомление
  async testSimplePush(): Promise<boolean> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ No user ID found');
        return false;
      }

      console.log('📤 Sending test push notification...');
      
      await this.pushService.sendPushNotification(
        userId,
        'Test Notification',
        'This is a test push notification from RADAR app',
        { test: true, timestamp: new Date().toISOString() },
        'system_alert',
        'medium'
      );

      console.log('✅ Test push notification sent successfully');
      return true;
    } catch (error) {
      console.error('❌ Error sending test push:', error);
      return false;
    }
  }

  // Тест 3: Push-уведомление об опасной зоне
  async testDangerZonePush(): Promise<boolean> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ No user ID found');
        return false;
      }

      console.log('🚨 Sending danger zone test notification...');
      
      await this.pushService.sendDangerZoneAlert(
        userId,
        'Test Danger Zone',
        'TIER_1',
        8
      );

      console.log('✅ Danger zone test notification sent successfully');
      return true;
    } catch (error) {
      console.error('❌ Error sending danger zone test:', error);
      return false;
    }
  }

  // Тест 4: Проверка настроек уведомлений
  async testNotificationSettings(): Promise<boolean> {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ No user ID found');
        return false;
      }

      const settings = await this.pushService.getNotificationSettings();
      
      if (!settings) {
        console.warn('⚠️ No notification settings found');
        return false;
      }

      console.log('✅ Notification settings found:', {
        enabled: settings.enabled,
        push_enabled: settings.push_enabled,
        danger_zone_alerts: settings.danger_zone_alerts,
        incident_alerts: settings.incident_alerts
      });

      return true;
    } catch (error) {
      console.error('❌ Error checking notification settings:', error);
      return false;
    }
  }

  // Полный тест всех функций
  async runFullTest(): Promise<void> {
    console.log('🧪 Starting full push notification test...');
    console.log('=====================================');
    
    const results = {
      fcmToken: await this.testFCMTokenStorage(),
      settings: await this.testNotificationSettings(),
      simplePush: await this.testSimplePush(),
      dangerZonePush: await this.testDangerZonePush()
    };

    console.log('=====================================');
    console.log('📊 Test Results:');
    console.log('- FCM Token:', results.fcmToken ? '✅ PASS' : '❌ FAIL');
    console.log('- Settings:', results.settings ? '✅ PASS' : '❌ FAIL');
    console.log('- Simple Push:', results.simplePush ? '✅ PASS' : '❌ FAIL');
    console.log('- Danger Zone Push:', results.dangerZonePush ? '✅ PASS' : '❌ FAIL');

    const allPassed = Object.values(results).every(result => result);
    
    console.log('=====================================');
    console.log('🎯 Overall:', allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
    
    if (allPassed) {
      console.log('🎉 Push notification system is ready for testing!');
    } else {
      console.log('⚠️ Fix the failing tests before proceeding');
    }
  }

  // Тест только опасных зон
  async testDangerZoneOnly(): Promise<void> {
    console.log('🚨 Testing danger zone notifications only...');
    console.log('=====================================');
    
    const userId = await getCurrentUserId();
    if (!userId) {
      console.error('❌ No user ID found');
      return;
    }

    console.log('👤 User ID:', userId);
    
    const fcmResult = await this.testFCMTokenStorage();
    const settingsResult = await this.testNotificationSettings();
    const dangerZoneResult = await this.testDangerZonePush();

    console.log('=====================================');
    console.log('📊 Danger Zone Test Results:');
    console.log('- FCM Token:', fcmResult ? '✅ PASS' : '❌ FAIL');
    console.log('- Settings:', settingsResult ? '✅ PASS' : '❌ FAIL');
    console.log('- Danger Zone Push:', dangerZoneResult ? '✅ PASS' : '❌ FAIL');
    
    const allPassed = fcmResult && settingsResult && dangerZoneResult;
    
    console.log('=====================================');
    console.log('🎯 Overall:', allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
  }
}

// Глобальные функции для удобства вызова из консоли
(window as any).testPushNotifications = async () => {
  const tester = new TestPushNotifications();
  await tester.runFullTest();
};

(window as any).testDangerZone = async () => {
  const tester = new TestPushNotifications();
  await tester.testDangerZoneOnly();
}; 