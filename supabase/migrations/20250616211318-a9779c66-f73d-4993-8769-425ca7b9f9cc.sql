
-- Создаем таблицу для веток обсуждений
CREATE TABLE public.community_threads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  creator_id UUID REFERENCES auth.users NOT NULL,
  is_main BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Создаем таблицу для сообщений в ветках
CREATE TABLE public.community_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id UUID REFERENCES public.community_threads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  content TEXT NOT NULL,
  is_anonymous BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Создаем таблицу для быстрых отчетов (observations)
CREATE TABLE public.community_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  location_lat NUMERIC,
  location_lng NUMERIC,
  location_address TEXT,
  is_anonymous BOOLEAN DEFAULT false,
  confirmations INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Создаем таблицу для подтверждений отчетов
CREATE TABLE public.report_confirmations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id UUID REFERENCES public.community_reports(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(report_id, user_id)
);

-- Включаем RLS для всех таблиц
ALTER TABLE public.community_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_confirmations ENABLE ROW LEVEL SECURITY;

-- Политики для community_threads (все пользователи могут читать, только авторизованные создавать)
CREATE POLICY "Anyone can view threads" 
  ON public.community_threads 
  FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create threads" 
  ON public.community_threads 
  FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = creator_id);

CREATE POLICY "Thread creators can update their threads" 
  ON public.community_threads 
  FOR UPDATE 
  USING (auth.uid() = creator_id);

-- Политики для community_messages (все пользователи могут читать, только авторизованные создавать)
CREATE POLICY "Anyone can view messages" 
  ON public.community_messages 
  FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create messages" 
  ON public.community_messages 
  FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Message authors can update their messages" 
  ON public.community_messages 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Политики для community_reports (все пользователи могут читать, только авторизованные создавать)
CREATE POLICY "Anyone can view reports" 
  ON public.community_reports 
  FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create reports" 
  ON public.community_reports 
  FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Report authors can update their reports" 
  ON public.community_reports 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Политики для report_confirmations
CREATE POLICY "Anyone can view confirmations" 
  ON public.report_confirmations 
  FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create confirmations" 
  ON public.report_confirmations 
  FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Включаем realtime для всех таблиц
ALTER TABLE public.community_threads REPLICA IDENTITY FULL;
ALTER TABLE public.community_messages REPLICA IDENTITY FULL;
ALTER TABLE public.community_reports REPLICA IDENTITY FULL;
ALTER TABLE public.report_confirmations REPLICA IDENTITY FULL;

-- Добавляем таблицы в публикацию realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_threads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.report_confirmations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.wanted_persons;

-- Добавляем триггер для обновления updated_at
CREATE TRIGGER update_community_threads_updated_at
  BEFORE UPDATE ON public.community_threads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_community_messages_updated_at
  BEFORE UPDATE ON public.community_messages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_community_reports_updated_at
  BEFORE UPDATE ON public.community_reports
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
