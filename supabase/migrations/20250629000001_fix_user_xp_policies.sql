-- Исправление RLS политик для user_xp
-- Разрешаем всем аутентифицированным пользователям видеть XP других пользователей

-- Удаляем старые политики
DROP POLICY IF EXISTS "Users can view their own XP" ON user_xp;
DROP POLICY IF EXISTS "Admins can view all XP" ON user_xp;

-- Создаем новую политику - все аутентифицированные пользователи могут видеть XP всех
CREATE POLICY "Authenticated users can view all XP" ON user_xp 
    FOR SELECT TO authenticated 
    USING (true);

-- Политика для вставки/обновления остается системной
DROP POLICY IF EXISTS "System can insert/update XP" ON user_xp;
CREATE POLICY "System can insert/update XP" ON user_xp 
    FOR ALL 
    USING (true); 