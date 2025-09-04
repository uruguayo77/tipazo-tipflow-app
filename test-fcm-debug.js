// 🔧 FCM Token Debug Script
// Запустите этот скрипт в DevTools консоли для диагностики

console.log('🔧 Starting FCM Token Debug...');

// Функция для полной диагностики FCM токенов
async function debugFCMTokens() {
  try {
    console.log('='.repeat(50));
    console.log('🔍 STEP 1: ПРОВЕРКА ПОЛЬЗОВАТЕЛЯ');
    
    // Импортируем необходимые модули
    const { getCurrentUserId } = await import('./src/services/authService.js');
    const { supabase } = await import('./src/integrations/supabase/client.js');
    
    // Проверяем пользователя
    const userId = await getCurrentUserId();
    console.log('👤 Current User ID:', userId);
    
    if (!userId) {
      console.error('❌ НЕТ АВТОРИЗОВАННОГО ПОЛЬЗОВАТЕЛЯ!');
      return;
    }
    
    // Проверяем сессию
    const { data: { session } } = await supabase.auth.getSession();
    console.log('🔐 Session exists:', !!session);
    console.log('🔐 Session user ID:', session?.user?.id);
    
    console.log('='.repeat(50));
    console.log('🔍 STEP 2: ПРОВЕРКА ТАБЛИЦЫ ТОКЕНОВ');
    
    // Проверяем существующие токены
    const { data: existingTokens, error: fetchError } = await supabase
      .from('push_notification_tokens')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    console.log('📊 Existing tokens:', existingTokens);
    console.log('📊 Fetch error:', fetchError);
    
    console.log('='.repeat(50));
    console.log('🔍 STEP 3: ТЕСТ ПРЯМОЙ ЗАПИСИ В БД');
    
    // Пробуем записать тестовый токен напрямую
    const testToken = 'test_token_' + Date.now();
    console.log('🧪 Trying to insert test token:', testToken);
    
    const { data: insertResult, error: insertError } = await supabase
      .from('push_notification_tokens')
      .insert({
        user_id: userId,
        fcm_token: testToken,
        device_type: 'test',
        is_active: true
      })
      .select();
    
    console.log('✅ Insert result:', insertResult);
    console.log('❌ Insert error:', insertError);
    
    if (insertError) {
      console.error('🚨 КРИТИЧЕСКАЯ ОШИБКА - НЕ МОЖЕМ ЗАПИСАТЬ В БД:', insertError);
      return;
    }
    
    console.log('='.repeat(50));
    console.log('🔍 STEP 4: ПРОВЕРКА FCM СЕРВИСА');
    
    // Проверяем Capacitor Platform
    const hasCapacitor = (window as any).Capacitor !== undefined;
    const isNative = hasCapacitor && (window as any).Capacitor.isNativePlatform();
    
    console.log('📱 Platform Info:', {
      hasCapacitor,
      isNative,
      userAgent: navigator.userAgent,
      platform: navigator.platform
    });
    
    console.log('='.repeat(50));
    console.log('🔍 STEP 5: ПРОВЕРКА PUSH NOTIFICATION SERVICE');
    
    const { PushNotificationService } = await import('./src/services/pushNotificationService.js');
    const pushService = PushNotificationService.getInstance();
    
    // Проверяем инициализацию
    console.log('🔧 PushNotificationService instance:', !!pushService);
    console.log('🔧 Service initialized:', pushService.isInitialized);
    
    console.log('='.repeat(50));
    console.log('🔍 STEP 6: ЗАПУСК ПОЛНОГО ТЕСТА FCM');
    
    // Запускаем тестирование push уведомлений
    const { testPushNotifications } = await import('./src/services/testPushNotifications.js');
    console.log('🧪 Running full push notifications test...');
    await testPushNotifications();
    
    console.log('='.repeat(50));
    console.log('✅ DEBUG COMPLETED');
    
  } catch (error) {
    console.error('💥 CRITICAL DEBUG ERROR:', error);
    console.error('Stack:', error.stack);
  }
}

// Запускаем диагностику
debugFCMTokens();

// Экспортируем функцию для повторного вызова
window.debugFCMTokens = debugFCMTokens; 