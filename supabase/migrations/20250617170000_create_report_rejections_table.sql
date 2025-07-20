-- Создаем таблицу report_rejections если она не существует
CREATE TABLE IF NOT EXISTS public.report_rejections (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id uuid NOT NULL REFERENCES public.community_reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(report_id, user_id)
);

-- Включаем RLS для таблицы
ALTER TABLE public.report_rejections ENABLE ROW LEVEL SECURITY;

-- Создаем политики для report_rejections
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

-- Политика для админов
CREATE POLICY "Admins can manage all rejections" 
  ON public.report_rejections 
  FOR ALL 
  USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'master_admin')
  );

-- Добавляем индексы для производительности
CREATE INDEX IF NOT EXISTS idx_report_rejections_report_id ON public.report_rejections(report_id);
CREATE INDEX IF NOT EXISTS idx_report_rejections_user_id ON public.report_rejections(user_id);

-- Добавляем колонку rejections в community_reports если она не существует
ALTER TABLE public.community_reports 
ADD COLUMN IF NOT EXISTS rejections integer DEFAULT 0;

-- Обновляем счетчики rejections для существующих записей
UPDATE public.community_reports 
SET rejections = (
  SELECT COUNT(*) 
  FROM public.report_rejections 
  WHERE report_rejections.report_id = community_reports.id
)
WHERE rejections IS NULL OR rejections = 0; 