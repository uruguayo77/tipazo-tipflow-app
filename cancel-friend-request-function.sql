-- Функция для отмены исходящего запроса дружбы
CREATE OR REPLACE FUNCTION cancel_friend_request(
  p_request_id UUID,
  p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_request_exists BOOLEAN;
BEGIN
  -- Проверяем, существует ли запрос и является ли пользователь его отправителем
  SELECT EXISTS(
    SELECT 1 FROM friends 
    WHERE id = p_request_id 
    AND user_id = p_user_id 
    AND status = 'pending'
  ) INTO v_request_exists;

  -- Если запрос не найден или пользователь не является отправителем
  IF NOT v_request_exists THEN
    RETURN FALSE;
  END IF;

  -- Удаляем запрос (отменяем его)
  DELETE FROM friends 
  WHERE id = p_request_id 
  AND user_id = p_user_id 
  AND status = 'pending';

  -- Проверяем, был ли запрос удален
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Создаем RLS политику для функции отмены запроса дружбы
CREATE POLICY "Users can cancel their own friend requests"
ON friends
FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id 
  AND status = 'pending'
); 