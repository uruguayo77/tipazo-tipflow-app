// Mapbox Geocoding утилита для получения адресов по координатам
// Поддерживает кэширование и многоязычность

interface CachedAddress {
  address: string;
  timestamp: number;
}

// Кэш для адресов (время жизни 1 час)
const addressCache = new Map<string, CachedAddress>();
const CACHE_DURATION = 60 * 60 * 1000; // 1 час в миллисекундах

/**
 * Форматирует адрес для более читаемого вида с акцентом на улицы
 * @param feature - Объект геолокации от Mapbox
 * @param language - Язык для форматирования
 * @returns Отформатированный адрес
 */
const formatDetailedAddress = (feature: any, language: string): string => {
  const context = feature.context || [];
  const properties = feature.properties || {};
  
  // Извлекаем компоненты адреса
  let street = '';
  let houseNumber = '';
  let neighborhood = '';
  let locality = '';
  let place = '';
  
  // Получаем номер дома и название улицы из основного объекта
  if (feature.place_type && feature.place_type.includes('address')) {
    houseNumber = feature.address || '';
    street = feature.text || '';
  } else if (feature.place_type && feature.place_type.includes('poi')) {
    // Для точек интереса используем их название
    street = feature.text || '';
  }
  
  // Извлекаем дополнительную информацию из контекста
  context.forEach((item: any) => {
    const itemType = item.id?.split('.')[0];
    switch (itemType) {
      case 'address':
        if (!street) street = item.text;
        break;
      case 'neighborhood':
        neighborhood = item.text;
        break;
      case 'locality':
        locality = item.text;
        break;
      case 'place':
        place = item.text;
        break;
    }
  });
  
  // Формируем адрес в зависимости от доступных компонентов
  let formattedAddress = '';
  
  if (street) {
    // Если есть улица, начинаем с неё
    if (houseNumber) {
      formattedAddress = `${street} ${houseNumber}`;
    } else {
      formattedAddress = street;
    }
    
    // Добавляем район если он есть и отличается от улицы
    if (neighborhood && neighborhood !== street && !formattedAddress.includes(neighborhood)) {
      formattedAddress += `, ${neighborhood}`;
    }
    
    // Добавляем населенный пункт
    const cityName = locality || place;
    if (cityName && !formattedAddress.includes(cityName)) {
      formattedAddress += `, ${cityName}`;
    }
  } else if (neighborhood) {
    // Если нет улицы, но есть район
    formattedAddress = neighborhood;
    const cityName = locality || place;
    if (cityName && !formattedAddress.includes(cityName)) {
      formattedAddress += `, ${cityName}`;
    }
  } else {
    // Fallback к стандартному place_name
    formattedAddress = feature.place_name || feature.text || '';
  }
  
  return formattedAddress;
};

/**
 * Получает читаемый адрес по координатам используя Mapbox Geocoding API
 * @param lat - Широта
 * @param lng - Долгота
 * @param language - Язык для адреса ('ru', 'es', 'en')
 * @param mapboxToken - Токен Mapbox
 * @returns Promise<string> - Читаемый адрес или координаты в случае ошибки
 */
export const getAddressFromCoordinates = async (
  lat: number, 
  lng: number, 
  language: string = 'en',
  mapboxToken: string
): Promise<string> => {
  // Создаем ключ для кэша
  const cacheKey = `${lat.toFixed(6)},${lng.toFixed(6)},${language}`;
  
  // Проверяем кэш
  const cached = addressCache.get(cacheKey);
  if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
    console.log('📍 Адрес получен из кэша:', cached.address);
    return cached.address;
  }

  try {
    console.log('🌐 Запрос адреса через Mapbox API для:', lat, lng);
    
    // Определяем язык для Mapbox API
    const mapboxLanguage = language === 'ru' ? 'ru' : 
                          language === 'es' ? 'es' : 'en';
    
    // Добавляем типы мест для получения более детальной информации
    const placeTypes = 'address,poi,neighborhood,locality,place';
    
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&language=${mapboxLanguage}&limit=1&types=${placeTypes}`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      
      // Используем улучшенное форматирование адреса
      const address = formatDetailedAddress(feature, language);
      
      // Сохраняем в кэш
      addressCache.set(cacheKey, {
        address,
        timestamp: Date.now()
      });
      
      console.log('✅ Детальный адрес получен:', address);
      return address;
    }
    
    // Если адрес не найден, возвращаем координаты
    const fallbackAddress = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    console.log('⚠️ Адрес не найден, используем координаты:', fallbackAddress);
    return fallbackAddress;
    
  } catch (error) {
    console.error('❌ Ошибка получения адреса:', error);
    
    // В случае ошибки возвращаем координаты
    const fallbackAddress = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    return fallbackAddress;
  }
};

/**
 * Получает краткий адрес (только улица и номер дома)
 * @param lat - Широта
 * @param lng - Долгота
 * @param language - Язык для адреса
 * @param mapboxToken - Токен Mapbox
 * @returns Promise<string> - Краткий адрес
 */
export const getShortAddress = async (
  lat: number, 
  lng: number, 
  language: string = 'en',
  mapboxToken: string
): Promise<string> => {
  try {
    const mapboxLanguage = language === 'ru' ? 'ru' : 
                          language === 'es' ? 'es' : 'en';
    
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&language=${mapboxLanguage}&limit=1&types=address`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const street = feature.text || '';
      const houseNumber = feature.address || '';
      
      if (street && houseNumber) {
        return `${street} ${houseNumber}`;
      } else if (street) {
        return street;
      }
    }
    
    // Fallback к полному адресу
    return await getAddressFromCoordinates(lat, lng, language, mapboxToken);
    
  } catch (error) {
    console.error('❌ Ошибка получения краткого адреса:', error);
    return await getAddressFromCoordinates(lat, lng, language, mapboxToken);
  }
};

/**
 * Получает адрес принудительно, без использования кэша
 * @param lat - Широта
 * @param lng - Долгота
 * @param language - Язык для адреса
 * @param mapboxToken - Токен Mapbox
 * @returns Promise<string> - Свежий адрес
 */
export const getFreshAddress = async (
  lat: number, 
  lng: number, 
  language: string = 'en',
  mapboxToken: string
): Promise<string> => {
  try {
    console.log('🔄 Принудительное обновление адреса для:', lat, lng);
    
    const mapboxLanguage = language === 'ru' ? 'ru' : 
                          language === 'es' ? 'es' : 'en';
    
    const placeTypes = 'address,poi,neighborhood,locality,place';
    
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&language=${mapboxLanguage}&limit=1&types=${placeTypes}`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.features && data.features.length > 0) {
      const feature = data.features[0];
      const address = formatDetailedAddress(feature, language);
      
      // Обновляем кэш с новым адресом
      const cacheKey = `${lat.toFixed(6)},${lng.toFixed(6)},${language}`;
      addressCache.set(cacheKey, {
        address,
        timestamp: Date.now()
      });
      
      console.log('✅ Свежий детальный адрес получен:', address);
      return address;
    }
    
    const fallbackAddress = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    console.log('⚠️ Адрес не найден, используем координаты:', fallbackAddress);
    return fallbackAddress;
    
  } catch (error) {
    console.error('❌ Ошибка получения свежего адреса:', error);
    const fallbackAddress = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    return fallbackAddress;
  }
};

/**
 * Очищает кэш адресов
 */
export const clearAddressCache = (): void => {
  addressCache.clear();
  console.log('🗑️ Кэш адресов очищен');
};

/**
 * Получает размер кэша
 */
export const getCacheSize = (): number => {
  return addressCache.size;
};

/**
 * Удаляет устаревшие записи из кэша
 */
export const cleanupCache = (): void => {
  const now = Date.now();
  let cleaned = 0;
  
  for (const [key, value] of addressCache.entries()) {
    if ((now - value.timestamp) >= CACHE_DURATION) {
      addressCache.delete(key);
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    console.log(`🧹 Очищено ${cleaned} устаревших записей из кэша`);
  }
};

/**
 * Обновляет адреса всех инцидентов в базе данных
 * ВНИМАНИЕ: Эта функция может занять много времени и использовать много API запросов
 * @param supabase - Клиент Supabase
 * @param mapboxToken - Токен Mapbox
 * @param language - Язык для адресов
 * @param limit - Максимальное количество инцидентов для обновления (по умолчанию 50)
 */
export const updateAllIncidentAddresses = async (
  supabase: any,
  mapboxToken: string,
  language: string = 'es',
  limit: number = 50
): Promise<{ updated: number; errors: number }> => {
  console.log('🔄 Начинаем обновление адресов инцидентов...');
  
  let updated = 0;
  let errors = 0;
  
  try {
    // Получаем инциденты с координатами
    const { data: incidents, error } = await supabase
      .from('incidents')
      .select('id, latitude, longitude, address')
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
      .limit(limit);
    
    if (error) {
      console.error('❌ Ошибка получения инцидентов:', error);
      return { updated: 0, errors: 1 };
    }
    
    console.log(`📋 Найдено ${incidents?.length || 0} инцидентов для обновления`);
    
    if (!incidents || incidents.length === 0) {
      return { updated: 0, errors: 0 };
    }
    
    // Обновляем адреса по одному с задержкой
    for (const incident of incidents) {
      try {
        console.log(`🌐 Обновляем адрес для инцидента ${incident.id}...`);
        
        // Получаем новый адрес
        const newAddress = await getFreshAddress(
          incident.latitude,
          incident.longitude,
          language,
          mapboxToken
        );
        
        // Обновляем в базе данных только если адрес изменился
        if (newAddress !== incident.address) {
          const { error: updateError } = await supabase
            .from('incidents')
            .update({ address: newAddress })
            .eq('id', incident.id);
          
          if (updateError) {
            console.error(`❌ Ошибка обновления инцидента ${incident.id}:`, updateError);
            errors++;
          } else {
            console.log(`✅ Адрес обновлен для инцидента ${incident.id}: ${newAddress}`);
            updated++;
          }
        } else {
          console.log(`⏭️ Адрес не изменился для инцидента ${incident.id}`);
        }
        
        // Задержка между запросами для соблюдения лимитов API
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (error) {
        console.error(`❌ Ошибка обработки инцидента ${incident.id}:`, error);
        errors++;
      }
    }
    
    console.log(`🎉 Обновление завершено: ${updated} успешно, ${errors} ошибок`);
    return { updated, errors };
    
  } catch (error) {
    console.error('❌ Критическая ошибка при обновлении адресов:', error);
    return { updated, errors: errors + 1 };
  }
};

/**
 * Глобальные функции для консоли браузера
 */
if (typeof window !== 'undefined') {
  (window as any).RadarGeocodingUtils = {
    clearCache: clearAddressCache,
    getCacheSize,
    cleanupCache,
    updateAllAddresses: updateAllIncidentAddresses,
    getFreshAddress,
    getShortAddress
  };
  
  console.log('🛠️ Утилиты геокодирования доступны в window.RadarGeocodingUtils');
  console.log('📖 Доступные функции:');
  console.log('  - clearCache() - очистить кэш адресов');
  console.log('  - getCacheSize() - размер кэша');
  console.log('  - cleanupCache() - очистить устаревшие записи');
  console.log('  - updateAllAddresses(supabase, token, language, limit) - обновить адреса в БД');
  console.log('  - getFreshAddress(lat, lng, lang, token) - получить свежий адрес');
} 