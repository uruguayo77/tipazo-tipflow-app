-- =====================================================
-- СОЗДАНИЕ ТАБЛИЦЫ REPORT_REJECTIONS И ПОЛИТИК
-- =====================================================

-- Создаем таблицу report_rejections если она не существует
CREATE TABLE IF NOT EXISTS public.report_rejections (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id uuid NOT NULL REFERENCES public.community_reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(report_id, user_id)
);

-- Включаем RLS для таблицы report_rejections
ALTER TABLE public.report_rejections ENABLE ROW LEVEL SECURITY;

-- Добавляем колонку rejections в community_reports если она не существует
ALTER TABLE public.community_reports 
ADD COLUMN IF NOT EXISTS rejections integer DEFAULT 0;

-- =====================================================
-- ПОЛИТИКИ ДЛЯ REPORT_REJECTIONS
-- =====================================================

-- Удаляем существующие политики если есть
DROP POLICY IF EXISTS "Users can view all rejections" ON public.report_rejections;
DROP POLICY IF EXISTS "Users can manage their own rejections" ON public.report_rejections;
DROP POLICY IF EXISTS "Users can delete their own rejections" ON public.report_rejections;
DROP POLICY IF EXISTS "Admins can manage all rejections" ON public.report_rejections;

-- Создаем новые политики для report_rejections
CREATE POLICY "Users can view all rejections" 
  ON public.report_rejections 
  FOR SELECT 
  USING (true);

CREATE POLICY "Users can manage their own rejections" 
  ON public.report_rejections 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rejections" 
  ON public.report_rejections 
  FOR DELETE 
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all rejections" 
  ON public.report_rejections 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'master_admin')
    )
  );

-- =====================================================
-- ОБНОВЛЕННЫЕ ПОЛИТИКИ ДЛЯ COMMUNITY_REPORTS
-- =====================================================

-- Удаляем старые политики для community_reports
DROP POLICY IF EXISTS "Users can delete their own reports or admins can delete any" ON public.community_reports;
DROP POLICY IF EXISTS "Community reports deletion policy" ON public.community_reports;

-- Создаем обновленную политику для удаления community_reports
CREATE POLICY "Community reports deletion policy" 
  ON public.community_reports 
  FOR DELETE 
  USING (
    -- Пользователи могут удалять свои отчеты
    auth.uid() = user_id OR 
    -- Админы и мастер админы могут удалять любые отчеты
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND role IN ('admin', 'master_admin')
    )
  );

-- =====================================================
-- ПОЛИТИКИ ДЛЯ REPORT_CONFIRMATIONS (обновление)
-- =====================================================

-- Удаляем старые политики для report_confirmations
DROP POLICY IF EXISTS "Users can manage confirmations" ON public.report_confirmations;

-- Создаем обновленные политики для report_confirmations
CREATE POLICY "Users can manage confirmations" 
  ON public.report_confirmations 
  FOR ALL 
  USING (
    auth.uid() = user_id OR 
    EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE user_roles.user_id = auth.uid() 
      AND role IN ('admin', 'master_admin')
    )
  );

-- =====================================================
-- ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ
-- =====================================================

-- Создаем индексы для report_rejections
CREATE INDEX IF NOT EXISTS idx_report_rejections_report_id ON public.report_rejections(report_id);
CREATE INDEX IF NOT EXISTS idx_report_rejections_user_id ON public.report_rejections(user_id);
CREATE INDEX IF NOT EXISTS idx_report_rejections_created_at ON public.report_rejections(created_at);

-- =====================================================
-- ФУНКЦИИ ДЛЯ АВТОМАТИЧЕСКОГО ОБНОВЛЕНИЯ СЧЕТЧИКОВ
-- =====================================================

-- Функция для обновления счетчика rejections
CREATE OR REPLACE FUNCTION update_report_rejections_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_reports 
    SET rejections = (
      SELECT COUNT(*) FROM public.report_rejections 
      WHERE report_id = NEW.report_id
    )
    WHERE id = NEW.report_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_reports 
    SET rejections = (
      SELECT COUNT(*) FROM public.report_rejections 
      WHERE report_id = OLD.report_id
    )
    WHERE id = OLD.report_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Функция для обновления счетчика confirmations
CREATE OR REPLACE FUNCTION update_report_confirmations_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_reports 
    SET confirmations = (
      SELECT COUNT(*) FROM public.report_confirmations 
      WHERE report_id = NEW.report_id
    )
    WHERE id = NEW.report_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_reports 
    SET confirmations = (
      SELECT COUNT(*) FROM public.report_confirmations 
      WHERE report_id = OLD.report_id
    )
    WHERE id = OLD.report_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- ТРИГГЕРЫ ДЛЯ АВТОМАТИЧЕСКОГО ОБНОВЛЕНИЯ СЧЕТЧИКОВ
-- =====================================================

-- Удаляем старые триггеры если есть
DROP TRIGGER IF EXISTS trigger_update_report_rejections_count ON public.report_rejections;
DROP TRIGGER IF EXISTS trigger_update_report_confirmations_count ON public.report_confirmations;

-- Создаем триггер для автоматического обновления счетчика rejections
CREATE TRIGGER trigger_update_report_rejections_count
  AFTER INSERT OR DELETE ON public.report_rejections
  FOR EACH ROW EXECUTE FUNCTION update_report_rejections_count();

-- Создаем триггер для автоматического обновления счетчика confirmations
CREATE TRIGGER trigger_update_report_confirmations_count
  AFTER INSERT OR DELETE ON public.report_confirmations
  FOR EACH ROW EXECUTE FUNCTION update_report_confirmations_count();

-- =====================================================
-- ОБНОВЛЕНИЕ СУЩЕСТВУЮЩИХ СЧЕТЧИКОВ
-- =====================================================

-- Обновляем счетчики rejections для существующих записей
UPDATE public.community_reports 
SET rejections = (
  SELECT COUNT(*) 
  FROM public.report_rejections 
  WHERE report_rejections.report_id = community_reports.id
);

-- Обновляем счетчики confirmations для существующих записей
UPDATE public.community_reports 
SET confirmations = (
  SELECT COUNT(*) 
  FROM public.report_confirmations 
  WHERE report_confirmations.report_id = community_reports.id
); 