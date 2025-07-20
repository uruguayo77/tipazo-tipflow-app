-- Добавляем поля для блокировки в таблицу profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS blocked_until TIMESTAMP WITH TIME ZONE;

-- Создаем политику для проверки блокировки при аутентификации
CREATE POLICY "blocked_users_cannot_access" ON profiles
  FOR ALL
  TO authenticated
  USING (
    NOT is_blocked OR 
    (blocked_until IS NOT NULL AND blocked_until < NOW())
  );

-- Создаем индекс для оптимизации запросов по полю is_blocked
CREATE INDEX IF NOT EXISTS idx_profiles_is_blocked ON profiles(is_blocked);

-- Добавляем триггер для автоматической разблокировки по истечении времени
CREATE OR REPLACE FUNCTION check_block_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.blocked_until IS NOT NULL AND NEW.blocked_until < NOW() THEN
    NEW.is_blocked := FALSE;
    NEW.blocked_until := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_block_status
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION check_block_status();

-- Добавляем политику для управления блокировкой (только для админов)
CREATE POLICY "admins_can_manage_blocks"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND (role = 'admin' OR role = 'master_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND (role = 'admin' OR role = 'master_admin')
    )
  );
