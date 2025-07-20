-- Исправляем проблемы с удалением community_reports

-- Сначала проверим и пересоздадим функцию has_role если нужно
CREATE OR REPLACE FUNCTION public.has_role(user_id uuid, role_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_roles.user_id = has_role.user_id 
    AND user_roles.role = role_name
  );
END;
$$;

-- Удаляем старые политики для community_reports
DROP POLICY IF EXISTS "Users can delete their own reports or admins can delete any" ON public.community_reports;
DROP POLICY IF EXISTS "Users can delete their own reports" ON public.community_reports;

-- Создаем новую политику для удаления community_reports
CREATE POLICY "Community reports deletion policy" 
  ON public.community_reports 
  FOR DELETE 
  USING (
    -- Пользователи могут удалять свои отчеты
    auth.uid() = user_id OR 
    -- Админы и мастер админы могут удалять любые отчеты
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Убеждаемся что RLS включен
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

-- Проверяем политики для связанных таблиц
-- Политики для report_confirmations
DROP POLICY IF EXISTS "Users can manage confirmations" ON public.report_confirmations;
CREATE POLICY "Users can manage confirmations" 
  ON public.report_confirmations 
  FOR ALL 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Политики для report_rejections  
DROP POLICY IF EXISTS "Users can manage rejections" ON public.report_rejections;
CREATE POLICY "Users can manage rejections" 
  ON public.report_rejections 
  FOR ALL 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Включаем RLS для связанных таблиц
ALTER TABLE public.report_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_rejections ENABLE ROW LEVEL SECURITY;

-- Добавляем функцию для отладки ролей пользователя
CREATE OR REPLACE FUNCTION public.debug_user_role(user_id uuid DEFAULT auth.uid())
RETURNS TABLE(user_id uuid, role text, has_admin boolean, has_master_admin boolean)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    debug_user_role.user_id,
    COALESCE(ur.role, 'user') as role,
    public.has_role(debug_user_role.user_id, 'admin') as has_admin,
    public.has_role(debug_user_role.user_id, 'master_admin') as has_master_admin
  FROM public.user_roles ur
  WHERE ur.user_id = debug_user_role.user_id
  UNION ALL
  SELECT 
    debug_user_role.user_id,
    'user' as role,
    false as has_admin,
    false as has_master_admin
  WHERE NOT EXISTS (
    SELECT 1 FROM public.user_roles ur WHERE ur.user_id = debug_user_role.user_id
  );
END;
$$; 