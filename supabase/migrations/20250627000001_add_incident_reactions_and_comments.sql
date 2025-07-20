-- Создаем таблицу для реакций на инциденты
CREATE TABLE IF NOT EXISTS public.incident_reactions (
    id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('confirm', 'reject')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(incident_id, user_id) -- Один пользователь может оставить только одну реакцию на инцидент
);

-- Создаем таблицу для комментариев к инцидентам
CREATE TABLE IF NOT EXISTS public.incident_comments (
    id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Добавляем RLS политики для реакций
ALTER TABLE public.incident_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Реакции видны всем пользователям"
    ON public.incident_reactions
    FOR SELECT
    USING (true);

CREATE POLICY "Пользователи могут создавать реакции"
    ON public.incident_reactions
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id AND
        NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND is_blocked = true
        )
    );

CREATE POLICY "Пользователи могут удалять свои реакции"
    ON public.incident_reactions
    FOR DELETE
    USING (auth.uid() = user_id);

-- Добавляем RLS политики для комментариев
ALTER TABLE public.incident_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Комментарии видны всем пользователям"
    ON public.incident_comments
    FOR SELECT
    USING (true);

CREATE POLICY "Пользователи могут создавать комментарии"
    ON public.incident_comments
    FOR INSERT
    WITH CHECK (
        auth.uid() = user_id AND
        NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND is_blocked = true
        )
    );

CREATE POLICY "Пользователи могут удалять свои комментарии"
    ON public.incident_comments
    FOR DELETE
    USING (auth.uid() = user_id);

CREATE POLICY "Администраторы могут удалять любые комментарии"
    ON public.incident_comments
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.user_roles
            WHERE user_id = auth.uid()
            AND role IN ('admin', 'master_admin')
        )
    );

-- Создаем функцию для подсчета реакций
CREATE OR REPLACE FUNCTION public.get_incident_reactions_count(incident_id UUID, reaction_type TEXT)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT COUNT(*)::INTEGER
    FROM public.incident_reactions
    WHERE incident_reactions.incident_id = incident_id
    AND incident_reactions.type = reaction_type;
$$;

-- Создаем функцию для подсчета комментариев
CREATE OR REPLACE FUNCTION public.get_incident_comments_count(incident_id UUID)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT COUNT(*)::INTEGER
    FROM public.incident_comments
    WHERE incident_comments.incident_id = incident_id;
$$;

-- Добавляем индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_incident_reactions_incident_id ON public.incident_reactions(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_reactions_user_id ON public.incident_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_incident_reactions_type ON public.incident_reactions(type);
CREATE INDEX IF NOT EXISTS idx_incident_comments_incident_id ON public.incident_comments(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_comments_user_id ON public.incident_comments(user_id);

-- Даем права на использование функций
GRANT EXECUTE ON FUNCTION public.get_incident_reactions_count TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_incident_comments_count TO authenticated;

-- Даем права на использование таблиц
GRANT ALL ON public.incident_reactions TO authenticated;
GRANT ALL ON public.incident_comments TO authenticated; 