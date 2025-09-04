# 🔧 FCM Token Автогенерация: Исправление Онбординга

## 🎯 Проблема

**ДО исправления:**
- ✅ Тестовая кнопка в админ панели работала корректно
- ❌ После онбординга FCM токен НЕ создавался автоматически
- ❌ Пользователи не получали пуш-уведомления после предоставления разрешений

## 🛠️ Корень проблемы

В методе `PushNotificationService.requestPermissionsAndInitialize()`:
1. ✅ Разрешения запрашивались корректно
2. ✅ `PushNotifications.register()` вызывался
3. ❌ **НО** обработчики событий (`registration`, `registrationError`) НЕ настраивались
4. ❌ Токен генерировался, но не сохранялся в базу данных

## ✅ Решение

### 1. Исправлен `PushNotificationService.requestPermissionsAndInitialize()`
```typescript
// ДО: Только запрос разрешений без настройки listeners
await PushNotifications.requestPermissions();
await PushNotifications.register();

// ПОСЛЕ: Полная настройка с обработчиками событий
await PushNotifications.requestPermissions();

// КРИТИЧЕСКИ ВАЖНО: Настраиваем listeners ДО регистрации
PushNotifications.addListener('registration', async (token) => {
  await this.saveFCMToken(token.value);
});
PushNotifications.addListener('registrationError', (error) => {
  console.error('Push registration error:', error);
});

await PushNotifications.register();
```

### 2. Добавлена функция `generateTokenOnly()`
Для случаев, когда нужен только токен без отправки тестового уведомления:
```typescript
export async function generateTokenOnly(): Promise<string | null> {
  // Получает FCM токен и регистрирует в БД без отправки уведомления
}
```

### 3. Исправлен `OnboardingFlow.tsx`
```typescript
// ДО: Использовал testPushNotifications() (отправлял тестовое уведомление)
await testPushNotifications();

// ПОСЛЕ: Использует правильный сервисный метод
const success = await PushNotificationService.getInstance().requestPermissionsAndInitialize();
```

### 4. Улучшено логирование
Подробные логи в `saveFCMToken()` для отладки процесса сохранения токенов.

## 🧪 Как протестировать

### Тест 1: Новая установка
1. Установить приложение
2. Пройти онбординг, дать разрешение на пуш-уведомления
3. **Ожидаемый результат:** В консоли должны появиться логи:
   ```
   🔐 Requesting push notification permissions...
   ✅ Push notification permissions granted
   🔧 Setting up push notification listeners...
   ✅ Push notification listeners configured
   📝 Registering for push notifications...
   🎫 Push registration success, token: [TOKEN]
   💾 Saving FCM token for user [USER_ID] on android device...
   ✅ FCM token saved successfully in database
   ```
4. Проверить в Supabase таблице `push_notification_tokens` - должен появиться новый активный токен

### Тест 2: Проверка в базе данных
```sql
-- Проверить FCM токены для пользователя
SELECT 
  user_id, 
  device_type, 
  LEFT(fcm_token, 20) || '...' as token_preview,
  is_active, 
  created_at,
  updated_at
FROM push_notification_tokens 
WHERE user_id = '[USER_ID]'
ORDER BY created_at DESC;
```

### Тест 3: Тестовое уведомление
1. После завершения онбординга
2. Перейти в админ панель → "Тест уведомлений"
3. **Ожидаемый результат:** Уведомление должно отправиться и прийти на устройство

### Тест 4: Консольная проверка
В DevTools консоли:
```javascript
// Проверить статус FCM токена
await window.generateTokenOnly();

// Полный тест системы
await window.testPushNotifications();
```

## 🔍 Отладка

### Если токен не создается:
1. Проверить логи в консоли на наличие ошибок
2. Убедиться что пользователь авторизован (`getCurrentUserId()` возвращает ID)
3. Проверить что разрешения предоставлены
4. Проверить сетевые запросы к Supabase

### Если токен создается, но уведомления не приходят:
1. Проверить что токен активен в БД (`is_active = true`)
2. Проверить настройки Firebase проекта
3. Проверить Edge Function `send_danger_zone_push`

## 📱 Поддерживаемые платформы

- ✅ **Android (Capacitor)** - автоматическое создание FCM токенов
- ✅ **Web (Firebase)** - автоматическое создание FCM токенов  
- ✅ **Переустановка приложения** - автоматическое обновление токенов

## 🔄 Обратная совместимость

- ✅ Тестовая кнопка в админ панели продолжает работать
- ✅ Старые токены остаются активными
- ✅ Автоматическое определение языка сохранено
- ✅ UI не изменен

## ✨ Ожидаемый результат

После исправления:
1. **Автоматическое создание токена** сразу после предоставления разрешений в онбординге
2. **Корректное сохранение в Supabase** с правильным `user_id` и `device_type`
3. **Работающие пуш-уведомления** без дополнительных действий пользователя
4. **Подробное логирование** для отладки и мониторинга

🎉 **Токен должен создаваться автоматически при первом разрешении пуш-уведомлений и корректно сохраняться в Supabase, как это сейчас работает через тестовую кнопку!** 