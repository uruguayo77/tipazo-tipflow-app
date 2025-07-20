-- Исправление таблицы notifications
-- Добавление недостающих полей

-- Добавляем поле is_read если его нет
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT false;

-- Добавляем поле read_at если его нет
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- Добавляем поле archived_at если его нет
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE;

-- Обновляем существующие записи
UPDATE notifications 
SET is_read = false 
WHERE is_read IS NULL;

-- Создаем индекс для оптимизации запросов
CREATE INDEX IF NOT EXISTS idx_notifications_user_read 
ON notifications(user_id, is_read);

-- Создаем индекс для архивированных уведомлений
CREATE INDEX IF NOT EXISTS idx_notifications_archived 
ON notifications(user_id, archived_at);

-- Проверяем структуру таблицы
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'notifications'
ORDER BY ordinal_position; 