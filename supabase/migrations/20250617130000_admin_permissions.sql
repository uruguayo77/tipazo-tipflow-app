-- Обновляем политики RLS для incidents - админы могут удалять любые инциденты
DROP POLICY IF EXISTS "Users can delete their own incidents" ON public.incidents;

CREATE POLICY "Users can delete their own incidents or admins can delete any" 
  ON public.incidents 
  FOR DELETE 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Обновляем политики RLS для community_messages - админы могут удалять любые сообщения
DROP POLICY IF EXISTS "Users can delete their own messages" ON public.community_messages;

CREATE POLICY "Users can delete their own messages or admins can delete any" 
  ON public.community_messages 
  FOR DELETE 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Обновляем политики RLS для community_threads - админы могут удалять любые треды
DROP POLICY IF EXISTS "Users can delete their own threads" ON public.community_threads;

CREATE POLICY "Users can delete their own threads or admins can delete any" 
  ON public.community_threads 
  FOR DELETE 
  USING (
    auth.uid() = creator_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Обновляем политики RLS для community_reports - админы могут удалять любые отчеты
DROP POLICY IF EXISTS "Users can delete their own reports" ON public.community_reports;

CREATE POLICY "Users can delete their own reports or admins can delete any" 
  ON public.community_reports 
  FOR DELETE 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Обновляем политики RLS для wanted_persons - админы могут удалять любые объявления
DROP POLICY IF EXISTS "Users can delete their own wanted persons" ON public.wanted_persons;

CREATE POLICY "Users can delete their own wanted persons or admins can delete any" 
  ON public.wanted_persons 
  FOR DELETE 
  USING (
    auth.uid() = user_id OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Добавляем политику для админов на просмотр всех ролей пользователей
CREATE POLICY "Admins can view all user roles" 
  ON public.user_roles 
  FOR SELECT 
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Политика для управления ролями: только мастер админ может управлять ролями админов
CREATE POLICY "Role management permissions" 
  ON public.user_roles 
  FOR ALL 
  USING (
    -- Мастер админ может управлять всеми ролями
    public.has_role(auth.uid(), 'master_admin') OR
    -- Админ может управлять только обычными пользователями
    (public.has_role(auth.uid(), 'admin') AND role = 'user')
  ); 