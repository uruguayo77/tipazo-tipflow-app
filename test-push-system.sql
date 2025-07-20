-- Тестирование системы push-уведомлений
-- Выполните этот SQL в Supabase Dashboard

-- 1. Проверяем систему для пользователя
SELECT test_push_notification_system('7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5');

-- 2. Проверяем FCM токены пользователя
SELECT 
  token,
  device_type,
  is_active,
  updated_at,
  LEFT(token, 20) || '...' as token_preview
FROM push_tokens 
WHERE user_id = '7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5'
ORDER BY updated_at DESC;

-- 3. Проверяем настройки уведомлений
SELECT 
  push_enabled,
  danger_zone_alerts,
  incident_alerts,
  sound_enabled,
  vibration_enabled
FROM notification_settings 
WHERE user_id = '7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5';

-- 4. Создаем настройки по умолчанию если их нет
INSERT INTO notification_settings (
  user_id,
  enabled,
  push_enabled,
  sound_enabled,
  vibration_enabled,
  danger_zone_alerts,
  incident_alerts,
  friend_requests,
  community_posts,
  emergency_broadcasts,
  traffic_alerts
) VALUES (
  '7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5',
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  false,
  true,
  false
) ON CONFLICT (user_id) DO UPDATE SET
  push_enabled = EXCLUDED.push_enabled,
  danger_zone_alerts = EXCLUDED.danger_zone_alerts;

-- 5. Проверяем статистику push-уведомлений
SELECT * FROM get_push_notification_stats('7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5');

-- 6. Проверяем последние логи push-уведомлений
SELECT 
  notification_type,
  title,
  success,
  error_message,
  created_at
FROM push_notification_logs 
WHERE user_id = '7c5f07a7-94fd-4764-ae2a-8fe2ca7ae5f5'
ORDER BY created_at DESC 
LIMIT 10; 