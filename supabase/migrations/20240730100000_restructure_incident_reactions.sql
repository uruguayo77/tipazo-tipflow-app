-- =================================================================
-- Безопасный скрипт для реструктуризации incident_reactions (можно выполнять несколько раз)
-- =================================================================

-- Шаг 1: Удаляем НОВЫЕ таблицы, если они вдруг уже существуют, чтобы начать с чистого листа.
-- CASCADE также удалит связанные с ними политики безопасности.
DROP TABLE IF EXISTS public.incident_reactions CASCADE;

-- Шаг 2: Заново создаем таблицы `incident_confirmations` и `incident_rejections`
-- Создание таблицы для подтверждений инцидентов
CREATE TABLE IF NOT EXISTS public.incident_confirmations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(incident_id, user_id) -- Один пользователь может подтвердить инцидент только один раз
);

-- Создание таблицы для отклонений инцидентов
CREATE TABLE IF NOT EXISTS public.incident_rejections (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(incident_id, user_id) -- Один пользователь может отклонить инцидент только один раз
);

-- Добавляем индексы для производительности
CREATE INDEX IF NOT EXISTS idx_incident_confirmations_incident_id ON public.incident_confirmations(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_confirmations_user_id ON public.incident_confirmations(user_id);
CREATE INDEX IF NOT EXISTS idx_incident_rejections_incident_id ON public.incident_rejections(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_rejections_user_id ON public.incident_rejections(user_id);

-- Добавляем поля счетчиков в таблицу incidents
ALTER TABLE public.incidents 
ADD COLUMN IF NOT EXISTS confirm_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS reject_count INTEGER DEFAULT 0;

-- Функция для обновления счетчика подтверждений
CREATE OR REPLACE FUNCTION update_incident_confirmations_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.incidents 
        SET confirm_count = (
            SELECT COUNT(*) FROM public.incident_confirmations 
            WHERE incident_id = NEW.incident_id
        )
        WHERE id = NEW.incident_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.incidents 
        SET confirm_count = (
            SELECT COUNT(*) FROM public.incident_confirmations 
            WHERE incident_id = OLD.incident_id
        )
        WHERE id = OLD.incident_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Функция для обновления счетчика отклонений
CREATE OR REPLACE FUNCTION update_incident_rejections_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.incidents 
        SET reject_count = (
            SELECT COUNT(*) FROM public.incident_rejections 
            WHERE incident_id = NEW.incident_id
        )
        WHERE id = NEW.incident_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.incidents 
        SET reject_count = (
            SELECT COUNT(*) FROM public.incident_rejections 
            WHERE incident_id = OLD.incident_id
        )
        WHERE id = OLD.incident_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Создаем триггеры для автоматического обновления счетчиков
DROP TRIGGER IF EXISTS trigger_update_incident_confirmations_count ON public.incident_confirmations;
CREATE TRIGGER trigger_update_incident_confirmations_count
    AFTER INSERT OR DELETE ON public.incident_confirmations
    FOR EACH ROW EXECUTE FUNCTION update_incident_confirmations_count();

DROP TRIGGER IF EXISTS trigger_update_incident_rejections_count ON public.incident_rejections;
CREATE TRIGGER trigger_update_incident_rejections_count
    AFTER INSERT OR DELETE ON public.incident_rejections
    FOR EACH ROW EXECUTE FUNCTION update_incident_rejections_count();

-- Включаем RLS для новых таблиц
ALTER TABLE public.incident_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_rejections ENABLE ROW LEVEL SECURITY;

-- RLS политики для incident_confirmations
CREATE POLICY "Подтверждения видны всем пользователям" ON public.incident_confirmations
    FOR SELECT USING (true);

CREATE POLICY "Пользователи могут создавать подтверждения" ON public.incident_confirmations
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND is_blocked = true
        )
    );

CREATE POLICY "Пользователи могут удалять свои подтверждения" ON public.incident_confirmations
    FOR DELETE USING (auth.uid() = user_id);

-- RLS политики для incident_rejections
CREATE POLICY "Отклонения видны всем пользователям" ON public.incident_rejections
    FOR SELECT USING (true);

CREATE POLICY "Пользователи могут создавать отклонения" ON public.incident_rejections
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND is_blocked = true
        )
    );

CREATE POLICY "Пользователи могут удалять свои отклонения" ON public.incident_rejections
    FOR DELETE USING (auth.uid() = user_id);

-- Обновляем существующие счетчики для всех инцидентов
UPDATE public.incidents 
SET confirm_count = (
    SELECT COUNT(*) 
    FROM public.incident_confirmations 
    WHERE incident_id = incidents.id
),
reject_count = (
    SELECT COUNT(*) 
    FROM public.incident_rejections 
    WHERE incident_id = incidents.id
); 