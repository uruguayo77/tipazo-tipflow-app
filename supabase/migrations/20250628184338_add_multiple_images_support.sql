-- Добавляем поддержку множественных фотографий для пропавших людей
ALTER TABLE wanted_persons
ADD COLUMN images text[] DEFAULT '{}';

-- Копируем существующие фотографии в новое поле
UPDATE wanted_persons
SET images = ARRAY[image_url]
WHERE image_url IS NOT NULL;

-- Создаем или обновляем политики безопасности
CREATE POLICY "Enable read access for all users" ON "public"."wanted_persons"
FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON "public"."wanted_persons"
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for admins and owners" ON "public"."wanted_persons"
FOR UPDATE USING (
  auth.role() IN ('admin', 'master_admin') OR 
  auth.uid() = user_id
);

CREATE POLICY "Enable delete for admins and owners" ON "public"."wanted_persons"
FOR DELETE USING (
  auth.role() IN ('admin', 'master_admin') OR 
  auth.uid() = user_id
); 