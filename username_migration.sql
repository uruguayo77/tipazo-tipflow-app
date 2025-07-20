-- Добавление поля username в таблицу profiles
-- Дата: $(date)
-- Описание: Добавляет поле username с проверкой уникальности и валидацией

-- 1. Добавляем поле username в таблицу profiles
ALTER TABLE profiles 
ADD COLUMN username TEXT;

-- 2. Создаем уникальный индекс для username (игнорируя NULL значения)
CREATE UNIQUE INDEX idx_profiles_username_unique 
ON profiles (username) 
WHERE username IS NOT NULL;

-- 3. Добавляем ограничение на длину username (3-20 символов)
ALTER TABLE profiles 
ADD CONSTRAINT chk_username_length 
CHECK (username IS NULL OR (length(username) >= 3 AND length(username) <= 20));

-- 4. Добавляем ограничение на формат username (только латинские буквы, цифры и подчеркивание)
ALTER TABLE profiles 
ADD CONSTRAINT chk_username_format 
CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_]+$');

-- 5. Добавляем комментарий к полю
COMMENT ON COLUMN profiles.username IS 'Уникальное имя пользователя (3-20 символов, латинские буквы, цифры, подчеркивание)';

-- 6. Создаем функцию для проверки уникальности username (для использования в приложении)
CREATE OR REPLACE FUNCTION check_username_availability(input_username TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Проверяем формат
    IF input_username IS NULL OR input_username = '' THEN
        RETURN FALSE;
    END IF;
    
    IF length(input_username) < 3 OR length(input_username) > 20 THEN
        RETURN FALSE;
    END IF;
    
    IF input_username !~ '^[a-zA-Z0-9_]+$' THEN
        RETURN FALSE;
    END IF;
    
    -- Проверяем уникальность
    RETURN NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE username = input_username
    );
END;
$$;

-- 7. Добавляем RLS политику для username (если включен RLS)
-- Пользователи могут читать username других пользователей, но изменять только свой
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'profiles'
    ) THEN
        -- Добавляем политику только если RLS уже настроен
        CREATE POLICY "Users can view usernames" ON profiles
            FOR SELECT USING (true);
        
        CREATE POLICY "Users can update own username" ON profiles
            FOR UPDATE USING (auth.uid() = id)
            WITH CHECK (auth.uid() = id);
    END IF;
END;
$$; 