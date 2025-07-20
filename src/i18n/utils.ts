import { InterpolationOptions, ValidationResult, LocaleStructure } from './types';

/**
 * Интерполяция строки с подстановкой значений
 * Поддерживает формат {key} и {{key}}
 */
export const interpolate = (
  template: string, 
  options?: InterpolationOptions
): string => {
  if (!options) return template;
  
  let result = template;
  
  // Поддерживаем оба формата: {key} и {{key}}
  Object.keys(options).forEach(key => {
    const value = String(options[key]);
    // Заменяем {key} формат
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    // Заменяем {{key}} формат для обратной совместимости
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  });
  
  return result;
};

/**
 * Валидация консистентности переводов между языками
 */
export const validateTranslations = (
  baseLocale: LocaleStructure,
  targetLocale: LocaleStructure,
  baseLanguage: string = 'en',
  targetLanguage: string
): ValidationResult => {
  const missingKeys: string[] = [];
  const extraKeys: string[] = [];
  const inconsistencies: string[] = [];

  // Проверяем каждый модуль
  Object.keys(baseLocale).forEach(moduleName => {
    const baseModule = baseLocale[moduleName as keyof LocaleStructure];
    const targetModule = targetLocale[moduleName as keyof LocaleStructure];

    if (!targetModule) {
      inconsistencies.push(`Missing module: ${moduleName} in ${targetLanguage}`);
      return;
    }

    // Проверяем ключи в модуле
    Object.keys(baseModule).forEach(key => {
      const fullKey = `${moduleName}.${key}`;
      
      if (!(key in targetModule)) {
        missingKeys.push(`${fullKey} (missing in ${targetLanguage})`);
      }
    });

    // Проверяем лишние ключи
    Object.keys(targetModule).forEach(key => {
      const fullKey = `${moduleName}.${key}`;
      
      if (!(key in baseModule)) {
        extraKeys.push(`${fullKey} (extra in ${targetLanguage})`);
      }
    });
  });

  return {
    isValid: missingKeys.length === 0 && extraKeys.length === 0 && inconsistencies.length === 0,
    missingKeys,
    extraKeys,
    inconsistencies
  };
};

/**
 * Извлечение ключа перевода с модулем
 * Пример: "auth.signIn" -> { module: "auth", key: "signIn" }
 */
export const parseTranslationKey = (fullKey: string): { module: string; key: string } => {
  const parts = fullKey.split('.');
  if (parts.length < 2) {
    return { module: 'common', key: fullKey };
  }
  
  const [module, ...keyParts] = parts;
  return { module, key: keyParts.join('.') };
};

/**
 * Создание плоского списка всех ключей для автодополнения
 */
export const flattenTranslationKeys = (locale: LocaleStructure): string[] => {
  const keys: string[] = [];
  
  Object.keys(locale).forEach(moduleName => {
    const module = locale[moduleName as keyof LocaleStructure];
    Object.keys(module).forEach(key => {
      keys.push(`${moduleName}.${key}`);
    });
  });
  
  return keys.sort();
};

/**
 * Преобразование legacy ключа в новый формат
 * Определяет модуль на основе семантики ключа
 */
export const mapLegacyKey = (legacyKey: string): string => {
  // Правила маппинга legacy ключей на модули
  const authKeys = ['welcome', 'signIn', 'signUp', 'email', 'password', 'confirmPassword', 'fullName', 'phone', 'login', 'register', 'forgot'];
  const navigationKeys = ['home', 'reports', 'community', 'wanted', 'profile', 'back'];
  const communityKeys = ['communityTitle', 'yourNeighborhood', 'neighborhoodChat', 'observations', 'createThread', 'threadTitle', 'messages'];
  const incidentKeys = ['reportIncident', 'quickReport', 'confirm', 'reject', 'incident', 'comments', 'addComment'];
  const wantedKeys = ['addWantedPerson', 'personName', 'age', 'description', 'lastSeenLocation', 'wanted', 'missing', 'found'];
  const profileKeys = ['profile', 'editProfile', 'changePassword', 'settings', 'notifications', 'language'];
  const notificationKeys = ['notification', 'alert', 'push', 'enable', 'disable'];
  const errorKeys = ['error', 'loading', 'failed', 'success', 'warning'];

  // Проверяем принадлежность к модулям
  if (authKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `auth.${legacyKey}`;
  }
  if (navigationKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `navigation.${legacyKey}`;
  }
  if (communityKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `community.${legacyKey}`;
  }
  if (incidentKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `incidents.${legacyKey}`;
  }
  if (wantedKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `wanted.${legacyKey}`;
  }
  if (profileKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `profile.${legacyKey}`;
  }
  if (notificationKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `notifications.${legacyKey}`;
  }
  if (errorKeys.some(key => legacyKey.toLowerCase().includes(key))) {
    return `errors.${legacyKey}`;
  }

  // По умолчанию относим к common
  return `common.${legacyKey}`;
};

/**
 * Логирование ошибок переводов в development режиме
 */
export const logTranslationError = (key: string, language: string, error: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(`[i18n] Translation error:`, {
      key,
      language,
      error,
      timestamp: new Date().toISOString()
    });
  }
}; 