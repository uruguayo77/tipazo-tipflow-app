# Переводы для добавления в LanguageContext.tsx

## Английская секция (en)

Добавить после строки `addedOn: 'Added on',`:

```typescript
wanted_no_photo: 'No Photo Available',
wanted_no_photo_desc: 'No photographs have been uploaded for this person',
wanted_status_active: 'Missing',
wanted_status_caught: 'Found',
wanted_status_inactive: 'Case Closed',
person_age: '{age} years old',
last_seen_location: 'Last Seen Location',
last_seen_date: 'Last Seen Date',
contact_info: 'Contact Information',
added_by: 'Added by',
added_on: 'Added on',
```

## Русская секция (ru)

Добавить после строки `inactive: 'Дело закрыто',`:

```typescript
noPhotoAvailable: 'Нет фотографии',
noPhotoDescription: 'Фотографии не были загружены для этого человека',
yearsOld: 'лет',
addedBy: 'Добавил',
addedOn: 'Добавлено',
wanted_no_photo: 'Нет фотографии',
wanted_no_photo_desc: 'Фотографии не были загружены для этого человека',
wanted_status_active: 'В розыске',
wanted_status_caught: 'Найден',
wanted_status_inactive: 'Дело закрыто',
person_age: '{age} лет',
last_seen_location: 'Место последнего появления',
last_seen_date: 'Дата последнего появления',
contact_info: 'Контактная информация',
added_by: 'Добавил',
added_on: 'Добавлено',
```

## Испанская секция (es)

Добавить после строки `addedOn: 'Agregado el',`:

```typescript
wanted_no_photo: 'Sin Foto Disponible',
wanted_no_photo_desc: 'No se han subido fotografías para esta persona',
wanted_status_active: 'Desaparecido',
wanted_status_caught: 'Encontrado',
wanted_status_inactive: 'Caso Cerrado',
person_age: '{age} años',
last_seen_location: 'Última Ubicación Vista',
last_seen_date: 'Fecha Última Vista',
contact_info: 'Información de Contacto',
added_by: 'Agregado por',
added_on: 'Agregado el',
```

## Проверка после добавления

После добавления всех переводов, проверьте следующие ключи в компоненте WantedPersonDetailDialog:

1. ✅ `wanted_no_photo` и `wanted_no_photo_desc` для отсутствующих фотографий
2. ✅ `wanted_status_active`, `wanted_status_caught`, `wanted_status_inactive` для статусов
3. ✅ `person_age` для отображения возраста
4. ✅ `last_seen_location` и `last_seen_date` для информации о последнем появлении
5. ✅ `contact_info` для контактной информации
6. ✅ `added_by` и `added_on` для информации о добавившем 