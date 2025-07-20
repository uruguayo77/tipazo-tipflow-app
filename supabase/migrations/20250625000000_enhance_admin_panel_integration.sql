-- Улучшение интеграции AdminPanel с Supabase
-- Добавление недостающих полей и улучшение RLS политик

-- Добавляем поле last_sign_in_at в profiles для отслеживания активности
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMP WITH TIME ZONE;

-- Создаем таблицу для премиум подписок (будущее использование)
CREATE TABLE IF NOT EXISTS user_subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_type TEXT NOT NULL CHECK (plan_type IN ('monthly', 'yearly')),
    status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled', 'trial')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    stripe_subscription_id TEXT,
    stripe_customer_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Включаем RLS для подписок
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;

-- Создаем функцию для обновления last_sign_in_at при входе
CREATE OR REPLACE FUNCTION update_last_sign_in()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE profiles 
    SET last_sign_in_at = NOW()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Создаем триггер для обновления last_sign_in_at
DROP TRIGGER IF EXISTS on_auth_user_signin ON auth.users;
CREATE TRIGGER on_auth_user_signin
    AFTER UPDATE OF last_sign_in_at ON auth.users
    FOR EACH ROW
    WHEN (OLD.last_sign_in_at IS DISTINCT FROM NEW.last_sign_in_at)
    EXECUTE FUNCTION update_last_sign_in();

-- Улучшаем RLS политики для админов

-- Политики для profiles - админы могут видеть и управлять всеми профилями
CREATE POLICY "Admins can view all profiles" ON profiles
    FOR SELECT TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

CREATE POLICY "Admins can update all profiles" ON profiles
    FOR UPDATE TO authenticated  
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

CREATE POLICY "Admins can delete profiles" ON profiles
    FOR DELETE TO authenticated
    USING (
        public.has_role(auth.uid(), 'master_admin')
    );

-- Политики для user_roles - улучшенные права доступа
DROP POLICY IF EXISTS "Admins can view all user roles" ON user_roles;
CREATE POLICY "Admins can view all user roles" ON user_roles
    FOR SELECT TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

-- Политики для user_xp - админы могут видеть XP всех пользователей
DROP POLICY IF EXISTS "Admins can view all XP" ON user_xp;
CREATE POLICY "Admins can view all XP" ON user_xp
    FOR SELECT TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

-- Политики для user_badges - админы могут видеть бейджи всех пользователей
DROP POLICY IF EXISTS "Admins can view all user badges" ON user_badges;
CREATE POLICY "Admins can view all user badges" ON user_badges
    FOR SELECT TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

-- Политики для user_subscriptions
CREATE POLICY "Users can view own subscription" ON user_subscriptions
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all subscriptions" ON user_subscriptions
    FOR SELECT TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

CREATE POLICY "Admins can manage subscriptions" ON user_subscriptions
    FOR ALL TO authenticated
    USING (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'master_admin')
    );

-- Добавляем триггер для обновления updated_at в user_subscriptions
CREATE TRIGGER update_user_subscriptions_updated_at
    BEFORE UPDATE ON user_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Создаем индексы для оптимизации запросов AdminPanel
CREATE INDEX IF NOT EXISTS idx_profiles_last_sign_in ON profiles(last_sign_in_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status ON user_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_expires_at ON user_subscriptions(expires_at);

-- Функция для получения статистики админ-панели
CREATE OR REPLACE FUNCTION get_admin_statistics()
RETURNS JSON AS $$
DECLARE
    result JSON;
    total_users INTEGER;
    admins_count INTEGER;
    master_admins_count INTEGER;
    premium_users INTEGER;
    active_today INTEGER;
    total_incidents INTEGER;
    incidents_today INTEGER;
    community_messages INTEGER;
BEGIN
    -- Общее количество пользователей
    SELECT COUNT(*) INTO total_users FROM profiles;
    
    -- Количество администраторов
    SELECT COUNT(*) INTO admins_count 
    FROM user_roles WHERE role = 'admin';
    
    -- Количество мастер-администраторов
    SELECT COUNT(*) INTO master_admins_count 
    FROM user_roles WHERE role = 'master_admin';
    
    -- Количество премиум пользователей
    SELECT COUNT(*) INTO premium_users 
    FROM user_subscriptions 
    WHERE status = 'active' AND expires_at > NOW();
    
    -- Активные пользователи за последние 24 часа
    SELECT COUNT(*) INTO active_today 
    FROM profiles 
    WHERE last_sign_in_at > NOW() - INTERVAL '24 hours';
    
    -- Общее количество инцидентов
    SELECT COUNT(*) INTO total_incidents FROM incidents;
    
    -- Инциденты за сегодня
    SELECT COUNT(*) INTO incidents_today 
    FROM incidents 
    WHERE created_at > CURRENT_DATE;
    
    -- Сообщения в сообществе
    SELECT COUNT(*) INTO community_messages FROM community_messages;
    
    -- Формируем JSON результат
    result := json_build_object(
        'totalUsers', total_users,
        'admins', admins_count,
        'masterAdmins', master_admins_count,
        'premiumUsers', premium_users,
        'activeToday', active_today,
        'totalIncidents', total_incidents,
        'incidentsToday', incidents_today,
        'communityMessages', community_messages,
        'updatedAt', NOW()
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для получения детальной информации о пользователе для админ-панели
CREATE OR REPLACE FUNCTION get_user_admin_details(target_user_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
    user_profile RECORD;
    user_role TEXT;
    user_xp_data RECORD;
    user_badges_count INTEGER;
    user_incidents_count INTEGER;
    user_messages_count INTEGER;
    subscription_info RECORD;
BEGIN
    -- Проверяем права доступа
    IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'master_admin')) THEN
        RAISE EXCEPTION 'Access denied';
    END IF;
    
    -- Получаем профиль пользователя
    SELECT * INTO user_profile FROM profiles WHERE id = target_user_id;
    
    -- Получаем роль пользователя
    SELECT role INTO user_role FROM user_roles WHERE user_id = target_user_id LIMIT 1;
    
    -- Получаем XP данные
    SELECT total_xp, current_level INTO user_xp_data FROM user_xp WHERE user_id = target_user_id;
    
    -- Количество бейджей
    SELECT COUNT(*) INTO user_badges_count FROM user_badges WHERE user_id = target_user_id;
    
    -- Количество инцидентов
    SELECT COUNT(*) INTO user_incidents_count FROM incidents WHERE user_id = target_user_id;
    
    -- Количество сообщений
    SELECT COUNT(*) INTO user_messages_count FROM community_messages WHERE user_id = target_user_id;
    
    -- Информация о подписке
    SELECT * INTO subscription_info FROM user_subscriptions WHERE user_id = target_user_id;
    
    -- Формируем результат
    result := json_build_object(
        'profile', row_to_json(user_profile),
        'role', COALESCE(user_role, 'user'),
        'totalXP', COALESCE(user_xp_data.total_xp, 0),
        'currentLevel', COALESCE(user_xp_data.current_level, 1),
        'badgesCount', user_badges_count,
        'incidentsCount', user_incidents_count,
        'messagesCount', user_messages_count,
        'subscription', row_to_json(subscription_info)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 