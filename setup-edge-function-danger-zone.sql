-- Создание Edge Function для отправки push-уведомлений об опасных зонах
-- Этот SQL файл нужно выполнить в Supabase Dashboard

-- 1. Создаем Edge Function
CREATE OR REPLACE FUNCTION send_danger_zone_push()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Эта функция будет заменена Edge Function
  RETURN json_build_object('status', 'placeholder');
END;
$$;

-- 2. Настройка переменных окружения для Edge Function
-- Выполните эти команды в Supabase CLI или Dashboard:

/*
ВАЖНО: Эти переменные нужно установить в Supabase Dashboard -> Settings -> Edge Functions

1. FIREBASE_PROJECT_ID = "radar-31017"
2. FIREBASE_SERVICE_ACCOUNT_KEY = "{
  \"type\": \"service_account\",
  \"project_id\": \"radar-31017\",
  \"private_key_id\": \"ваш-private-key-id\",
  \"private_key\": \"-----BEGIN PRIVATE KEY-----\\nваш-private-key\\n-----END PRIVATE KEY-----\\n\",
  \"client_email\": \"firebase-adminsdk-xxxxx@radar-31017.iam.gserviceaccount.com\",
  \"client_id\": \"ваш-client-id\",
  \"auth_uri\": \"https://accounts.google.com/o/oauth2/auth\",
  \"token_uri\": \"https://oauth2.googleapis.com/token\",
  \"auth_provider_x509_cert_url\": \"https://www.googleapis.com/oauth2/v1/certs\",
  \"client_x509_cert_url\": \"https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40radar-31017.iam.gserviceaccount.com\"
}"

3. SUPABASE_SERVICE_ROLE_KEY = "ваш-service-role-key"
*/

-- 3. Создаем таблицу для логов push-уведомлений (если не существует)
CREATE TABLE IF NOT EXISTS push_notification_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  notification_type VARCHAR(50),
  title TEXT,
  body TEXT,
  data JSONB,
  fcm_token TEXT,
  success BOOLEAN,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Включаем RLS для таблицы логов
ALTER TABLE push_notification_logs ENABLE ROW LEVEL SECURITY;

-- 5. Создаем политику для админов
CREATE POLICY "Admins can view all push logs" ON push_notification_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'master_admin')
    )
  );

-- 6. Создаем индексы для производительности
CREATE INDEX IF NOT EXISTS idx_push_logs_user_id ON push_notification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_push_logs_created_at ON push_notification_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_push_logs_success ON push_notification_logs(success);

-- 7. Создаем функцию для получения статистики push-уведомлений
CREATE OR REPLACE FUNCTION get_push_notification_stats(target_user_id UUID DEFAULT NULL)
RETURNS TABLE (
  total_sent BIGINT,
  total_success BIGINT,
  total_failed BIGINT,
  success_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::BIGINT as total_sent,
    COUNT(CASE WHEN success = true THEN 1 END)::BIGINT as total_success,
    COUNT(CASE WHEN success = false THEN 1 END)::BIGINT as total_failed,
    CASE 
      WHEN COUNT(*) > 0 THEN 
        ROUND((COUNT(CASE WHEN success = true THEN 1 END)::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
      ELSE 0
    END as success_rate
  FROM push_notification_logs
  WHERE (target_user_id IS NULL OR user_id = target_user_id);
END;
$$;

-- 8. Создаем функцию для очистки старых логов (старше 30 дней)
CREATE OR REPLACE FUNCTION cleanup_old_push_logs()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM push_notification_logs 
  WHERE created_at < NOW() - INTERVAL '30 days';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- 9. Создаем функцию для тестирования push-уведомлений
CREATE OR REPLACE FUNCTION test_push_notification_system(target_user_id UUID)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_token TEXT;
  user_settings RECORD;
  result json;
BEGIN
  -- Проверяем FCM токен пользователя
  SELECT token INTO user_token
  FROM push_tokens 
  WHERE user_id = target_user_id 
    AND is_active = true 
  ORDER BY updated_at DESC 
  LIMIT 1;
  
  -- Проверяем настройки уведомлений
  SELECT * INTO user_settings
  FROM notification_settings
  WHERE user_id = target_user_id;
  
  -- Формируем результат
  result := json_build_object(
    'user_id', target_user_id,
    'has_fcm_token', user_token IS NOT NULL,
    'fcm_token_preview', CASE 
      WHEN user_token IS NOT NULL THEN LEFT(user_token, 20) || '...'
      ELSE NULL
    END,
    'has_settings', user_settings IS NOT NULL,
    'settings', CASE 
      WHEN user_settings IS NOT NULL THEN json_build_object(
        'push_enabled', user_settings.push_enabled,
        'danger_zone_alerts', user_settings.danger_zone_alerts
      )
      ELSE NULL
    END,
    'ready_for_push', (user_token IS NOT NULL AND user_settings.push_enabled = true)
  );
  
  RETURN result;
END;
$$;

-- 10. Комментарии для настройки
/*
СЛЕДУЮЩИЕ ШАГИ:

1. Выполните этот SQL в Supabase Dashboard
2. Настройте переменные окружения в Settings -> Edge Functions
3. Создайте Edge Function с кодом TypeScript
4. Протестируйте функцию

ВАЖНО: Убедитесь, что у вас есть:
- Firebase Service Account Key
- Правильно настроенный Firebase проект
- FCM токены пользователей в таблице push_tokens
*/ 