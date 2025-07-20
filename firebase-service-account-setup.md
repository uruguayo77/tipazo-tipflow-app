# Настройка Firebase Service Account Key для V1 API

## 🔑 **ШАГ 1: Создание Service Account Key**

### **1. Откройте Firebase Console**
- Перейдите в **Project Settings** → **Service accounts**
- Или используйте прямую ссылку: `https://console.firebase.google.com/project/radar-31017/settings/serviceaccounts/adminsdk`

### **2. Создайте новый ключ**
1. Нажмите **"Generate new private key"**
2. Выберите **JSON** формат
3. Нажмите **"Generate key"**
4. Сохраните файл (например, `firebase-service-account.json`)

### **3. Структура Service Account Key**
```json
{
  "type": "service_account",
  "project_id": "radar-31017",
  "private_key_id": "xxxxxxxxxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@radar-31017.iam.gserviceaccount.com",
  "client_id": "xxxxxxxxxxxxxxxxxx",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40radar-31017.iam.gserviceaccount.com"
}
```

## 🚀 **ШАГ 2: Настройка в Supabase**

### **1. Откройте Supabase Dashboard**
- Перейдите в **Settings** → **Edge Functions** → **Environment variables**

### **2. Добавьте переменные окружения**
```
FIREBASE_PROJECT_ID = radar-31017
FIREBASE_SERVICE_ACCOUNT_KEY = {весь JSON контент из файла}
```

### **3. Пример настройки FIREBASE_SERVICE_ACCOUNT_KEY**
```json
{"type":"service_account","project_id":"radar-31017","private_key_id":"xxxxxxxxxx","private_key":"-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-xxxxx@radar-31017.iam.gserviceaccount.com","client_id":"xxxxxxxxxxxxxxxxxx","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40radar-31017.iam.gserviceaccount.com"}
```

## 🧪 **ШАГ 3: Создание Edge Function**

### **1. Создайте новую Edge Function**
- Название: `send_danger_zone_push`
- Скопируйте код из файла `edge-function-v1-working.ts`

### **2. Деплой функции**
- Нажмите **"Deploy function"**
- Дождитесь успешного деплоя

## 🎯 **ШАГ 4: Тестирование**

### **Request Body для тестирования:**
```json
{
  "user_id": "7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5",
  "tier": "TIER_1",
  "zone_name": "Test Danger Zone",
  "risk_level": 8
}
```

### **Ожидаемый результат:**
```json
{
  "success": true,
  "message": "Push notification sent successfully",
  "fcm_result": {...},
  "test_data": {
    "user_id": "7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5",
    "tier": "TIER_1",
    "zone_name": "Test Danger Zone",
    "risk_level": 8,
    "api_version": "v1",
    "project_id": "radar-31017",
    "fcm_token_used": "cp0bdPKoQBe89xMa6Sdd...",
    "access_token_length": 2048
  }
}
```

## ⚠️ **ВАЖНЫЕ ЗАМЕЧАНИЯ**

1. **Безопасность**: Service Account Key содержит приватный ключ - храните его в безопасности
2. **Формат JSON**: Убедитесь, что JSON корректно отформатирован в переменной окружения
3. **Права доступа**: Service Account автоматически получает права Firebase Admin SDK
4. **Тестирование**: Сначала функция покажет ошибку авторизации - это нормально для тестового режима

## 🔧 **АЛЬТЕРНАТИВНЫЙ ПОДХОД**

Если возникают проблемы с JWT подписью, можно временно использовать Legacy API:
1. Включите "Cloud Messaging API (Legacy)" в Firebase Console
2. Используйте `edge-function-minimal.ts` с `FCM_SERVER_KEY` 