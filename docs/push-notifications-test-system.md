# 🔔 Push Notifications Test System Documentation

## 📊 Overview

Исправленная тестовая система push-уведомлений в файле `src/services/testPushNotifications.ts` предоставляет полнофункциональную систему для тестирования и отладки push-уведомлений в приложении RADAR.

## ✅ Исправленные проблемы

### 1. **Критическая ошибка в FCM токене**
- **Проблема**: `token.token.substring()` - неправильное обращение к полю
- **Исправление**: `token.fcm_token.substring()` - правильное имя поля в БД

### 2. **Утечка памяти в Android FCM**
- **Проблема**: Слушатели событий не удалялись после получения токена
- **Исправление**: Добавлена правильная очистка слушателей с `await` и `remove()`

### 3. **Хардкод Supabase конфигурации**
- **Проблема**: Хардкодированные URL и ключи в тестовых функциях
- **Исправление**: Использование `supabase.functions.invoke()` с сессией

### 4. **Дублирование FCM токенов**
- **Проблема**: Отсутствие проверки на существующие активные токены
- **Исправление**: Проверка перед вставкой нового токена

## 🏗️ Архитектура системы

### Основные компоненты:

#### 1. **Platform Detection**
```typescript
const isCapacitor = () => {
  const hasCapacitor = (window as any).Capacitor !== undefined;
  const isNative = hasCapacitor && (window as any).Capacitor.isNativePlatform();
  return hasCapacitor && isNative;
};
```

#### 2. **FCM Token Management**
- `getAndroidFCMToken()` - Получение токена для Android через Capacitor
- `getWebFCMToken()` - Получение токена для веб через Firebase
- `getFCMToken()` - Универсальная функция выбора платформы

#### 3. **Database Integration**
- `registerFCMToken()` - Регистрация токена в таблице `push_notification_tokens`
- Проверка дублирования токенов
- Деактивация старых токенов

#### 4. **Testing Framework**
- `TestPushNotifications` класс с полным набором тестов
- Индивидуальные тесты для каждого компонента
- Комплексное тестирование всей системы

## 🔧 Функции тестирования

### Основные функции:

#### 1. **setupPushNotifications()**
```typescript
// Полная настройка push-уведомлений
const token = await setupPushNotifications();
```

#### 2. **testPushNotifications()**
```typescript
// Тестирование через Edge Function
await testPushNotifications();
```

#### 3. **TestPushNotifications класс**
```typescript
const tester = new TestPushNotifications();

// Полное тестирование
await tester.runFullTest();

// Тестирование только опасных зон
await tester.testDangerZoneOnly();
```

### Индивидуальные тесты:

1. **testFCMTokenStorage()** - Проверка хранения FCM токенов
2. **testSimplePush()** - Простое push-уведомление
3. **testDangerZonePush()** - Уведомление об опасной зоне
4. **testNotificationSettings()** - Проверка настроек уведомлений

## 🗄️ База данных

### Используемые таблицы:

#### 1. **push_notification_tokens**
```sql
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key)
- fcm_token: TEXT
- device_type: TEXT ('android' | 'web')
- is_active: BOOLEAN
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

#### 2. **notification_settings**
```sql
- user_id: UUID (Primary Key)
- enabled: BOOLEAN
- push_enabled: BOOLEAN
- danger_zone_alerts: BOOLEAN
- incident_alerts: BOOLEAN
```

#### 3. **push_notification_logs**
```sql
- id: UUID (Primary Key)
- user_id: UUID
- title: TEXT
- body: TEXT
- data: JSONB
- sent_at: TIMESTAMP
- status: TEXT
```

## 🔥 Firebase Configuration

### Web Configuration:
```typescript
const firebaseConfig = {
  apiKey: "AIzaSyDzhARcf5psBIWRGarOOTRk2bMqrj2qyig",
  authDomain: "radar-31017.firebaseapp.com",
  projectId: "radar-31017",
  storageBucket: "radar-31017.firebasestorage.app",
  messagingSenderId: "210340122791",
  appId: "1:210340122791:web:d799a0ad5ea61ff2b88b82",
  measurementId: "G-108PC3R7LG"
};

const vapidKey = "BCC3peAm5wD42b9gy7WlU-iNSf2XLXcKW9yPGZtJMiXoRUsMjRQSlWEyR9iy1ILIlPUXeTnu2w8k8P1OrN4IR7g";
```

## 🚀 Edge Function Integration

### Endpoint: `send_danger_zone_push`
```typescript
const response = await supabase.functions.invoke('send_danger_zone_push', {
  body: {
    user_id: userId,
    tier: 'TIER_1',
    zone_name: 'Test Danger Zone',
    risk_level: 8
  },
  headers: {
    'Authorization': `Bearer ${session.access_token}`
  }
});
```

## 🧪 Как использовать тестовую систему

### 1. **Через консоль браузера:**
```javascript
// Настройка push-уведомлений
await setupPushNotifications();

// Тестирование
await testPushNotifications();

// Полное тестирование
await window.testPushNotifications();

// Тестирование опасных зон
await window.testDangerZone();
```

### 2. **Программно:**
```typescript
import { TestPushNotifications, setupPushNotifications } from './testPushNotifications';

// Создание экземпляра тестера
const tester = new TestPushNotifications();

// Запуск полного теста
await tester.runFullTest();
```

## 📋 Результаты тестирования

### Ожидаемый вывод:
```
🧪 Starting full push notification test...
=====================================
✅ FCM Token: PASS
✅ Settings: PASS  
✅ Simple Push: PASS
✅ Danger Zone Push: PASS
=====================================
🎯 Overall: ✅ ALL TESTS PASSED
🎉 Push notification system is ready for testing!
```

## ⚠️ Требования для тестирования

1. **Авторизованный пользователь** - необходима активная сессия
2. **Разрешения браузера** - для веб push-уведомлений
3. **Firebase конфигурация** - правильные ключи и настройки
4. **Supabase Edge Function** - развернутая функция `send_danger_zone_push`
5. **База данных** - все необходимые таблицы созданы

## 🔄 Workflow тестирования

1. Пользователь авторизуется в системе
2. Вызывается `setupPushNotifications()` для получения FCM токена
3. Токен сохраняется в БД с проверкой дублирования
4. Запускаются тесты через `TestPushNotifications`
5. Проверяется отправка через Edge Function
6. Анализируются результаты и логи

## 🎯 Готовность к миграции

Тестовая система полностью исправлена и готова для:
- ✅ Миграции в основную систему `pushNotificationService.ts`
- ✅ Исправления `backgroundLocationService.ts`
- ✅ Обновления зависимых сервисов
- ✅ Финального тестирования всей системы