-- Добавляем поля для блокировки в таблицу profiles
ALTER TABLE profiles
ADD COLUMN is_blocked BOOLEAN DEFAULT FALSE,
ADD COLUMN blocked_until TIMESTAMP WITH TIME ZONE;

-- Создаем политику для проверки блокировки при аутентификации
CREATE POLICY "blocked_users_cannot_access" ON profiles
  FOR ALL
  TO authenticated
  USING (
    NOT is_blocked OR 
    (blocked_until IS NOT NULL AND blocked_until < NOW())
  ); 