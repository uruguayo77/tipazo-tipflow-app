# Настройка Supabase MCP для Cursor

Этот гайд поможет вам подключить Supabase MCP (Model Context Protocol) к Cursor для прямого взаимодействия с базой данных через AI.

## Что такое Supabase MCP?

MCP позволяет AI ассистентам (как Cursor) напрямую взаимодействовать с вашим Supabase проектом:
- Выполнять SQL запросы
- Управлять таблицами и схемой
- Получать конфигурацию проекта
- Анализировать данные
- Создавать миграции

## Шаги настройки

### 1. Создание Personal Access Token

1. Откройте https://supabase.com/dashboard/account/tokens
2. Нажмите **"Generate new token"**
3. Дайте ему имя: `Cursor MCP Server`
4. Скопируйте токен (он больше не будет показан!)

### 2. Настройка конфигурации

1. Откройте файл `.cursor/mcp.json` в корне проекта
2. Замените `<YOUR_PERSONAL_ACCESS_TOKEN_HERE>` на ваш токен:

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": [
        "-y",
        "@supabase/mcp-server-supabase@latest",
        "--read-only",
        "--project-ref=vqxdqcqseawmvfmayoib"
      ],
      "env": {
        "SUPABASE_ACCESS_TOKEN": "sbp_ваш_токен_здесь"
      }
    }
  }
}
```

### 3. Активация в Cursor

1. Откройте Cursor
2. Перейдите в **Settings → MCP**
3. Вы должны увидеть зеленый статус "Active" для Supabase сервера
4. Если статус красный, проверьте токен и перезапустите Cursor

### 4. Проверка работы

Попробуйте задать вопросы AI в Cursor:

- "Покажи структуру таблицы incidents"
- "Сколько записей в таблице users?"
- "Создай миграцию для добавления поля status в таблицу incidents"
- "Покажи последние 10 инцидентов"

## Возможности MCP

### Управление проектом
- `list_projects` - список всех проектов
- `get_project` - информация о проекте
- `create_project` - создание нового проекта

### Операции с базой данных
- `list_tables` - список таблиц
- `execute_sql` - выполнение SQL запросов
- `apply_migration` - применение миграций
- `list_migrations` - список миграций

### Конфигурация
- `get_project_url` - URL API проекта
- `get_anon_key` - анонимный ключ API

### Edge Functions
- `list_edge_functions` - список функций
- `deploy_edge_function` - деплой функций

## Безопасность

- Используется флаг `--read-only` для безопасности
- Ограничено конкретным проектом через `--project-ref`
- Токен хранится локально в конфигурации

## Решение проблем

### Ошибка подключения
1. Проверьте правильность токена
2. Убедитесь что токен активен в Supabase
3. Перезапустите Cursor

### Сервер не активен
1. Проверьте что Node.js установлен
2. Проверьте интернет соединение
3. Попробуйте обновить пакет: `npx @supabase/mcp-server-supabase@latest`

### Отсутствие прав
1. Убедитесь что токен имеет нужные права
2. Проверьте что вы владелец/администратор проекта

## Информация о проекте

- **Project ID**: vqxdqcqseawmvfmayoib
- **Project URL**: https://vqxdqcqseawmvfmayoib.supabase.co
- **Режим**: Read-only (только чтение)
- **Область**: Ограничено текущим проектом

После настройки вы сможете задавать вопросы о базе данных прямо в Cursor, и AI будет иметь доступ к вашим данным Supabase! 