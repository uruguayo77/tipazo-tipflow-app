# Настройка Firebase MCP для Cursor

Полное руководство по настройке Firebase MCP (Model Context Protocol) для взаимодействия с Firebase через Cursor AI.

## Что такое Firebase MCP?

Firebase MCP позволяет AI ассистентам напрямую взаимодействовать с вашим Firebase проектом:
- Управление Firebase Auth (пользователи, роли)
- Работа с Firestore (запросы, коллекции, документы)
- Управление Firebase Storage (файлы, папки)
- Мониторинг Firebase Analytics
- Управление Firebase Functions
- Работа с Firebase Hosting

## Пошаговая настройка

### 1. Установка зависимостей

Запустите скрипт установки:
```bash
./setup-firebase-mcp.bat
```

Или установите вручную:
```bash
npm install -g firebase-tools
npm install -g @firebase/mcp-server
npm install firebase-admin
```

### 2. Создание Firebase проекта

1. Перейдите в [Firebase Console](https://console.firebase.google.com/)
2. Создайте новый проект или выберите существующий
3. Включите нужные сервисы:
   - Authentication
   - Firestore Database
   - Storage
   - Analytics (опционально)
   - Functions (опционально)
   - Hosting (опционально)

### 3. Создание Service Account

1. Откройте [Firebase Console](https://console.firebase.google.com/)
2. Выберите ваш проект
3. Перейдите в **Settings → Service accounts**
4. Нажмите **"Generate new private key"**
5. Скачайте JSON файл и сохраните в безопасном месте
6. Переименуйте файл в `firebase-service-account.json`

### 4. Настройка переменных окружения

1. Скопируйте переменные из `firebase-env-template.txt` в ваш `.env` файл:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Firebase Admin SDK
FIREBASE_ADMIN_SDK_KEY_PATH=./firebase-service-account.json
FIREBASE_ADMIN_PROJECT_ID=your_project_id
```

2. Найдите значения в Firebase Console → Project Settings → General

### 5. Обновление MCP конфигурации

Обновите `.cursor/mcp.json` с вашими данными:

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": [
        "@supabase/mcp-server-supabase",
        "--read-only",
        "--project-ref=vqxdqcqseawmvfmayoib"
      ],
      "env": {
        "SUPABASE_ACCESS_TOKEN": "sbp_a67eef767c8cae36d8105ed3e905d71a03f9011d"
      }
    },
    "firebase": {
      "command": "npx",
      "args": [
        "-y",
        "@firebase/mcp-server@latest"
      ],
      "env": {
        "FIREBASE_PROJECT_ID": "your_actual_project_id",
        "GOOGLE_APPLICATION_CREDENTIALS": "./firebase-service-account.json"
      }
    }
  }
}
```

### 6. Авторизация в Firebase

```bash
firebase login
```

### 7. Инициализация Firebase в проекте

```bash
firebase init
```

Выберите нужные сервисы:
- Firestore
- Functions (опционально)
- Hosting
- Storage

### 8. Перезапуск Cursor

1. Закройте Cursor
2. Откройте заново
3. Убедитесь, что Firebase MCP активен в **Settings → MCP**

## Использование Firebase MCP

После настройки вы можете:

### Работа с Firestore
```
"Создай коллекцию users в Firestore"
"Добавь документ в коллекцию posts"
"Выполни запрос к коллекции events"
```

### Управление Authentication
```
"Покажи всех пользователей"
"Создай нового пользователя с email"
"Обнови роль пользователя"
```

### Работа с Storage
```
"Загрузи файл в Storage"
"Создай папку images"
"Получи URL файла"
```

### Firebase Functions
```
"Создай новую функцию"
"Деплой функций"
"Посмотри логи функций"
```

## Безопасность

- Никогда не коммитьте файлы с ключами в Git
- Добавьте `firebase-service-account.json` в `.gitignore`
- Используйте переменные окружения для sensitive данных
- Регулярно ротируйте service account ключи

## Troubleshooting

### Ошибка: "Project not found"
- Проверьте правильность FIREBASE_PROJECT_ID
- Убедитесь, что проект существует в Firebase Console

### Ошибка: "Permission denied"
- Проверьте права service account
- Убедитесь, что путь к JSON файлу правильный

### MCP сервер не запускается
- Убедитесь, что установлены все зависимости
- Проверьте синтаксис `.cursor/mcp.json`
- Перезапустите Cursor

## Дополнительные ресурсы

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)

## Поддержка

Если у вас возникли проблемы, проверьте:
1. Правильность переменных окружения
2. Права service account
3. Статус Firebase проекта
4. Логи MCP сервера в Cursor 