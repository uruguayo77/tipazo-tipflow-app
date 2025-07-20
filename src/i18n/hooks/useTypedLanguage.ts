import { useLanguage } from './useLanguage';
import { 
  TranslationKey, 
  TypedTranslationFunction, 
  TypedLanguageConfig,
  FullTranslationKey,
  LegacyTranslationKey 
} from '../generated-types';

// Типобезопасный хук для переводов с полной поддержкой автодополнения
export function useTypedLanguage(): TypedLanguageConfig {
  const { language, setLanguage, t } = useLanguage();

  // Типобезопасная функция перевода
  const typedT: TypedTranslationFunction = (key: TranslationKey, options?: Record<string, string | number>) => {
    return t(key, options);
  };

  return {
    language,
    setLanguage,
    t: typedT,
  };
}

// Специализированные хуки для отдельных модулей
export function useAuthTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `auth.${import('../generated-types').AuthKeys}` | import('../generated-types').AuthKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useCommunityTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `community.${import('../generated-types').CommunityKeys}` | import('../generated-types').CommunityKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useIncidentsTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `incidents.${import('../generated-types').IncidentsKeys}` | import('../generated-types').IncidentsKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useWantedTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `wanted.${import('../generated-types').WantedKeys}` | import('../generated-types').WantedKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useProfileTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `profile.${import('../generated-types').ProfileKeys}` | import('../generated-types').ProfileKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useCommonTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `common.${import('../generated-types').CommonKeys}` | import('../generated-types').CommonKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

export function useErrorTranslations() {
  const { t } = useTypedLanguage();
  
  return {
    t: (key: `errors.${import('../generated-types').ErrorKeys}` | import('../generated-types').ErrorKeys, options?: Record<string, string | number>) => t(key, options)
  };
}

// Утилитарные хуки для проверки типов
export function useTranslationValidation() {
  const { t } = useTypedLanguage();
  
  return {
    // Проверка существования ключа с type safety
    isValidKey: (key: string): key is TranslationKey => {
      try {
        const result = t(key as TranslationKey);
        return result !== key; // Если перевод найден, возвращается не сам ключ
      } catch {
        return false;
      }
    },
    
    // Безопасный перевод с fallback
    safeT: (key: TranslationKey, fallback: string, options?: Record<string, string | number>) => {
      try {
        const result = t(key, options);
        return result === key ? fallback : result;
      } catch {
        return fallback;
      }
    },
    
    // Получение всех доступных ключей модуля
    getModuleKeys: (module: keyof import('../generated-types').TypedTranslationKeys) => {
      // В production это будет заменено на статический список
      // Здесь используется для разработки и дебага
      return [];
    }
  };
}

// Re-export для удобства
export type { 
  TranslationKey, 
  TypedTranslationFunction, 
  TypedLanguageConfig,
  FullTranslationKey,
  LegacyTranslationKey 
} from '../generated-types'; 