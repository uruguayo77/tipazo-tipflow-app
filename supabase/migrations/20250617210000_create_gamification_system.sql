-- Создание системы геймификации: XP, уровни и бейджи

-- Таблица для хранения XP пользователей
CREATE TABLE IF NOT EXISTS user_xp (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    total_xp INTEGER DEFAULT 0,
    current_level INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

-- Справочник всех доступных бейджей
CREATE TABLE IF NOT EXISTS badges (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    name_es VARCHAR(100) NOT NULL,
    name_ru VARCHAR(100) NOT NULL,
    description_en TEXT,
    description_es TEXT,
    description_ru TEXT,
    emoji VARCHAR(10) NOT NULL,
    category VARCHAR(50) DEFAULT 'general',
    auto_award BOOLEAN DEFAULT true,
    condition_type VARCHAR(50), -- 'reports_count', 'confirmations_count', 'photos_count', etc.
    condition_value INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Связь пользователей и полученных бейджей
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
    awarded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    awarded_by UUID REFERENCES auth.users(id), -- NULL для автоматических, ID админа для ручных
    reason TEXT, -- Причина присвоения (для ручных)
    UNIQUE(user_id, badge_id)
);

-- История транзакций XP
CREATE TABLE IF NOT EXISTS xp_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL, -- 'report_created', 'report_confirmed', 'chat_message', etc.
    xp_change INTEGER NOT NULL,
    reference_id UUID, -- ID связанного объекта (репорт, сообщение и т.д.)
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Вставляем базовые бейджи
INSERT INTO badges (code, name_en, name_es, name_ru, emoji, description_en, description_es, description_ru, condition_type, condition_value) VALUES
('first_report', 'First Report', 'Primer Reporte', 'Первый репорт', '📍', 'Created your first incident report', 'Creaste tu primer reporte de incidente', 'Создал первый отчет об инциденте', 'reports_count', 1),
('danger_hunter', 'Danger Hunter', 'Cazador de peligro', 'Охотник за опасностями', '🧨', 'Reported 3 incidents', 'Reportaste 3 incidentes', 'Сообщил о 3 инцидентах', 'reports_count', 3),
('urban_explorer', 'Urban Explorer', 'Explorador urbano', 'Городской исследователь', '🗺️', 'Reports from 3+ different areas', 'Reportes de 3+ áreas diferentes', 'Отчеты из 3+ разных районов', 'areas_count', 3),
('community_voice', 'Community Voice', 'Voz de la comunidad', 'Голос сообщества', '📢', 'Received 10+ confirmations', 'Recibiste 10+ confirmaciones', 'Получил 10+ подтверждений', 'confirmations_count', 10),
('visual_eye', 'Visual Eye', 'Ojo visual', 'Зоркий глаз', '📷', 'Added 5+ photos/videos', 'Agregaste 5+ fotos/videos', 'Добавил 5+ фото/видео', 'photos_count', 5),
('local_protector', 'Local Protector', 'Protector local', 'Местный защитник', '🛡️', 'First responder on scene', 'Primer respondiente en escena', 'Первый на месте происшествия', 'first_responder', 1),
('consistent', 'Consistent', 'Constante', 'Постоянный', '🔄', 'Active for 7 days in a row', 'Activo por 7 días seguidos', 'Активен 7 дней подряд', 'consecutive_days', 7),
('advisor', 'Advisor', 'Consejero', 'Советник', '🧠', 'Suggestion approved by moderator', 'Sugerencia aprobada por moderador', 'Предложение одобрено модератором', 'approved_suggestions', 1),
('radar_elite', 'Radar Elite', 'Radar Elite', 'Радар Элита', '👑', 'Reached Comandante level', 'Alcanzaste el nivel Comandante', 'Достиг уровня Командир', 'level_reached', 6);

-- Функция для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Триггер для автоматического обновления updated_at в user_xp
CREATE TRIGGER update_user_xp_updated_at BEFORE UPDATE ON user_xp
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Функция для расчета уровня по XP
CREATE OR REPLACE FUNCTION calculate_level(xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    IF xp >= 2000 THEN RETURN 6; -- Comandante
    ELSIF xp >= 1000 THEN RETURN 5; -- Patrullero
    ELSIF xp >= 600 THEN RETURN 4; -- Vigilante
    ELSIF xp >= 300 THEN RETURN 3; -- Radar Ciudadano
    ELSIF xp >= 100 THEN RETURN 2; -- Reportero
    ELSE RETURN 1; -- Observador
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Функция для добавления XP пользователю
CREATE OR REPLACE FUNCTION add_user_xp(
    p_user_id UUID,
    p_xp_change INTEGER,
    p_action_type VARCHAR(50),
    p_reference_id UUID DEFAULT NULL,
    p_description TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    current_xp INTEGER;
    new_xp INTEGER;
    old_level INTEGER;
    new_level INTEGER;
BEGIN
    -- Получаем текущий XP или создаем запись
    INSERT INTO user_xp (user_id, total_xp, current_level)
    VALUES (p_user_id, 0, 1)
    ON CONFLICT (user_id) DO NOTHING;
    
    -- Получаем текущие значения
    SELECT total_xp, current_level INTO current_xp, old_level
    FROM user_xp WHERE user_id = p_user_id;
    
    -- Рассчитываем новые значения
    new_xp := GREATEST(0, current_xp + p_xp_change); -- XP не может быть отрицательным
    new_level := calculate_level(new_xp);
    
    -- Обновляем XP и уровень
    UPDATE user_xp 
    SET total_xp = new_xp, current_level = new_level
    WHERE user_id = p_user_id;
    
    -- Записываем транзакцию
    INSERT INTO xp_transactions (user_id, action_type, xp_change, reference_id, description)
    VALUES (p_user_id, p_action_type, p_xp_change, p_reference_id, p_description);
    
    -- Если уровень повысился, проверяем бейджи
    IF new_level > old_level AND new_level = 6 THEN
        -- Присваиваем бейдж Radar Elite
        INSERT INTO user_badges (user_id, badge_id)
        SELECT p_user_id, id FROM badges WHERE code = 'radar_elite'
        ON CONFLICT (user_id, badge_id) DO NOTHING;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- RLS политики
ALTER TABLE user_xp ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_transactions ENABLE ROW LEVEL SECURITY;

-- Политики для user_xp
CREATE POLICY "Users can view their own XP" ON user_xp FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all XP" ON user_xp FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'master_admin')
    )
);
CREATE POLICY "System can insert/update XP" ON user_xp FOR ALL USING (true);

-- Политики для badges (все могут читать)
CREATE POLICY "Anyone can view badges" ON badges FOR SELECT USING (true);
CREATE POLICY "Admins can manage badges" ON badges FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'master_admin')
    )
);

-- Политики для user_badges
CREATE POLICY "Users can view their own badges" ON user_badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all user badges" ON user_badges FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'master_admin')
    )
);
CREATE POLICY "System can award badges" ON user_badges FOR INSERT USING (true);
CREATE POLICY "Admins can manage user badges" ON user_badges FOR ALL USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'master_admin')
    )
);

-- Политики для xp_transactions
CREATE POLICY "Users can view their own transactions" ON xp_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all transactions" ON xp_transactions FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('admin', 'master_admin')
    )
);
CREATE POLICY "System can create transactions" ON xp_transactions FOR INSERT USING (true); 