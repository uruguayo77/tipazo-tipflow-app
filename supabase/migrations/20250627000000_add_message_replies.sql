-- Устанавливаем правильную схему и права
SET search_path TO public;

-- Включаем RLS
ALTER TABLE thread_messages ENABLE ROW LEVEL SECURITY;

-- Добавляем поле reply_to_id в таблицу thread_messages
ALTER TABLE thread_messages
ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES thread_messages(id) ON DELETE SET NULL;

-- Добавляем индекс для оптимизации запросов с reply_to_id
CREATE INDEX IF NOT EXISTS idx_thread_messages_reply_to_id ON thread_messages(reply_to_id);

-- Удаляем старые политики, если они существуют
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON thread_messages;
DROP POLICY IF EXISTS "Enable insert for authenticated users with reply check" ON thread_messages;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON thread_messages;

-- Создаем новые политики
CREATE POLICY "Enable read access for all authenticated users"
    ON thread_messages FOR SELECT
    TO authenticated
    USING (true);

-- Создаем базовую политику для вставки сообщений
CREATE POLICY "Enable insert for authenticated users"
    ON thread_messages FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = user_id
    );

-- Создаем функцию для проверки, что reply_to_id указывает на сообщение из того же треда
CREATE OR REPLACE FUNCTION public.check_reply_to_same_thread()
RETURNS TRIGGER AS $$
DECLARE
    reply_thread_id UUID;
BEGIN
    IF NEW.reply_to_id IS NOT NULL THEN
        -- Получаем thread_id сообщения, на которое отвечаем
        SELECT thread_id INTO reply_thread_id
        FROM thread_messages
        WHERE id = NEW.reply_to_id;

        -- Проверяем, что сообщение существует и принадлежит тому же треду
        IF reply_thread_id IS NULL OR reply_thread_id != NEW.thread_id THEN
            RAISE EXCEPTION 'reply_to_id must reference a message from the same thread';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Создаем триггер для проверки reply_to_id при вставке и обновлении
DROP TRIGGER IF EXISTS check_reply_to_same_thread_trigger ON thread_messages;
CREATE TRIGGER check_reply_to_same_thread_trigger
    BEFORE INSERT OR UPDATE ON thread_messages
    FOR EACH ROW
    EXECUTE FUNCTION public.check_reply_to_same_thread();

-- Добавляем индекс для оптимизации запросов по thread_id и reply_to_id
CREATE INDEX IF NOT EXISTS idx_thread_messages_thread_reply ON thread_messages(thread_id, reply_to_id);

-- Создаем представление для получения информации о сообщениях вместе с ответами
DROP VIEW IF EXISTS thread_messages_with_replies;
CREATE VIEW thread_messages_with_replies AS
SELECT 
    m.*,
    r.id as reply_to_message_id,
    r.content as reply_to_content,
    r.user_id as reply_to_user_id,
    r.is_anonymous as reply_to_is_anonymous,
    r.created_at as reply_to_created_at
FROM thread_messages m
LEFT JOIN thread_messages r ON m.reply_to_id = r.id;

-- Устанавливаем права на представление
GRANT SELECT ON thread_messages_with_replies TO authenticated;

-- Даем права на использование функции
GRANT EXECUTE ON FUNCTION public.check_reply_to_same_thread() TO authenticated;

-- Даем права на использование таблицы
GRANT ALL ON thread_messages TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated; 