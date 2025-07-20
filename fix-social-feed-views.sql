-- Исправление существующей таблицы social_feed_views

-- 1. Добавляем недостающую колонку viewed_at
ALTER TABLE social_feed_views 
ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL;

-- 2. Добавляем уникальное ограничение (если не существует)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'social_feed_views' 
    AND constraint_type = 'UNIQUE'
    AND constraint_name = 'social_feed_views_post_id_user_id_unique'
  ) THEN
    ALTER TABLE social_feed_views 
    ADD CONSTRAINT social_feed_views_post_id_user_id_unique UNIQUE(post_id, user_id);
  END IF;
END $$;

-- 3. Включаем RLS если не включено
ALTER TABLE social_feed_views ENABLE ROW LEVEL SECURITY;

-- 4. Создаем индексы для производительности
CREATE INDEX IF NOT EXISTS idx_social_feed_views_post_id ON social_feed_views(post_id);
CREATE INDEX IF NOT EXISTS idx_social_feed_views_user_id ON social_feed_views(user_id);
CREATE INDEX IF NOT EXISTS idx_social_feed_views_viewed_at ON social_feed_views(viewed_at);

-- 5. Удаляем старые политики если существуют
DROP POLICY IF EXISTS "Allow read access to social_feed_views" ON social_feed_views;
DROP POLICY IF EXISTS "Allow authenticated users to insert views" ON social_feed_views;
DROP POLICY IF EXISTS "Allow users to update own views" ON social_feed_views;
DROP POLICY IF EXISTS "Allow users to delete own views" ON social_feed_views;

-- 6. Создаем новые RLS политики
CREATE POLICY "Allow read access to social_feed_views"
ON social_feed_views FOR SELECT
USING (true);

CREATE POLICY "Allow authenticated users to insert views"
ON social_feed_views FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to update own views"
ON social_feed_views FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to delete own views"
ON social_feed_views FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 7. Убедимся, что у таблицы social_feed_posts есть поле view_count
ALTER TABLE social_feed_posts 
ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0 NOT NULL;

-- 8. Создаем функцию для автоматического обновления счетчика
CREATE OR REPLACE FUNCTION update_post_view_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE social_feed_posts 
    SET view_count = (
      SELECT COUNT(*) 
      FROM social_feed_views 
      WHERE post_id = NEW.post_id
    )
    WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE social_feed_posts 
    SET view_count = (
      SELECT COUNT(*) 
      FROM social_feed_views 
      WHERE post_id = OLD.post_id
    )
    WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Удаляем старые триггеры и создаем новые
DROP TRIGGER IF EXISTS trigger_update_view_count_on_insert ON social_feed_views;
DROP TRIGGER IF EXISTS trigger_update_view_count_on_delete ON social_feed_views;

CREATE TRIGGER trigger_update_view_count_on_insert
  AFTER INSERT ON social_feed_views
  FOR EACH ROW
  EXECUTE FUNCTION update_post_view_count();

CREATE TRIGGER trigger_update_view_count_on_delete
  AFTER DELETE ON social_feed_views
  FOR EACH ROW
  EXECUTE FUNCTION update_post_view_count();

-- 10. Инициализируем счетчики просмотров для существующих постов
UPDATE social_feed_posts 
SET view_count = (
  SELECT COUNT(*) 
  FROM social_feed_views 
  WHERE post_id = social_feed_posts.id
); 