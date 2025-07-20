# План внедрения исторических маркеров инцидентов

## Цель

Модифицировать систему так, чтобы после истечения срока действия инцидента он не удалялся, а преобразовывался в "исторический маркер" на карте. Эти маркеры будут видимы только при определенном уровне приближения и будут автоматически удаляться через 90 дней.

---

## Фаза 1: Бэкенд (База данных Supabase)

### Шаг 1.1: Создание таблицы для исторических данных

Нам нужна новая таблица для хранения упрощенной информации об истекших инцидентах.

**SQL-скрипт для создания таблицы `historical_incidents`:**

```sql
-- Таблица для хранения исторических данных об инцидентах
CREATE TABLE public.historical_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_incident_id UUID NOT NULL,
    incident_type TEXT NOT NULL,
    title TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    expired_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Индекс для быстрого поиска по дате истечения (для очистки)
CREATE INDEX idx_historical_incidents_expired_at ON public.historical_incidents(expired_at);

-- Политики безопасности (RLS)
ALTER TABLE public.historical_incidents ENABLE ROW LEVEL SECURITY;

-- Разрешаем аутентифицированным пользователям читать все исторические данные
CREATE POLICY "Allow authenticated users to read historical incidents"
ON public.historical_incidents
FOR SELECT
TO authenticated
USING (true);
```

### Шаг 1.2: Модификация логики истечения инцидентов

Вместо полного удаления инцидента, нам нужно будет выполнять две операции: `INSERT` в `historical_incidents`, а затем `DELETE` из основной таблицы `incidents`. Идеально это сделать через хранимую процедуру в Supabase, чтобы обеспечить атомарность операции.

**SQL-функция для архивации:**
```sql
CREATE OR REPLACE FUNCTION archive_and_delete_incident(incident_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Вставляем данные в архивную таблицу
    INSERT INTO public.historical_incidents (original_incident_id, incident_type, title, latitude, longitude, expired_at)
    SELECT id, incident_type, title, latitude, longitude, now()
    FROM public.incidents
    WHERE id = incident_id;

    -- Удаляем из основной таблицы
    DELETE FROM public.incidents
    WHERE id = incident_id;
END;
$$ LANGUAGE plpgsql;
```

### Шаг 1.3: Автоматическая очистка старых записей (старше 90 дней)

Мы настроим в Supabase scheduled job (через `pg_cron`), который будет раз в сутки запускать функцию для удаления старых исторических маркеров.

**SQL-функция для очистки:**
```sql
CREATE OR REPLACE FUNCTION delete_old_historical_incidents()
RETURNS VOID AS $$
BEGIN
    DELETE FROM public.historical_incidents
    WHERE expired_at < now() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;
```
**Команда для `pg_cron` (выполняется в Supabase SQL Editor):**
```sql
-- Запускать каждый день в 3:00 ночи
SELECT cron.schedule('daily-historical-cleanup', '0 3 * * *', 'SELECT delete_old_historical_incidents()');
```

---

## Фаза 2: Фронтенд (React, Mapbox)

### Шаг 2.1: Получение исторических данных

Создадим новый хук `useHistoricalIncidents.ts` для загрузки данных из таблицы `historical_incidents`.

### Шаг 2.2: Обновление логики удаления

В файле `src/components/MainScreen.tsx` (и других местах, где есть удаление, например `IncidentDetailDialog.tsx`) мы заменим прямое удаление `supabase.from('incidents').delete()` на вызов RPC-функции `archive_and_delete_incident`.

### Шаг 2.3: Отображение исторических маркеров на карте

В `MainScreen.tsx` мы добавим новый слой на карту Mapbox специально для исторических данных.

1.  **Добавить источник данных:** В `useEffect`, где мы получаем данные, вызовем `useHistoricalIncidents` и добавим новый `source` на карту.
2.  **Добавить слой:** Создадим новый слой типа `circle` (круги).
    *   `paint`: Установим белый цвет (`#ffffff`) и небольшой радиус.
    *   `minzoom`: **Ключевой параметр.** Установим минимальный уровень зума (например, `14`), при котором слой становится видимым. Это скроет маркеры при отдалении карты.
3.  **Добавить интерактивность:** Добавим обработчик клика `map.on('click', 'historical-layer', ...)` который будет создавать `Popup` с информацией (название и тип) из свойств кликнутого маркера.

---
## Подтверждение

Пожалуйста, изучите этот план. Если он вас устраивает, подтвердите, и мы приступим к его реализации шаг за шагом. 