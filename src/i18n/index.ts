// Main exports for the new i18n system
// Export legacy compatibility layer for seamless migration
export { useLanguage } from './legacy';

// Export types
export type { 
  SupportedLanguage, 
  TranslationModule, 
  TranslationFunction, 
  LanguageConfig,
  LocaleStructure,
  AllTranslations 
} from './types';

// Export typesafe types (Phase 4: Type Safety)
export type {
  TranslationKey,
  TypedTranslationFunction,
  TypedLanguageConfig,
  FullTranslationKey,
  LegacyTranslationKey,
  AuthKeys,
  CommunityKeys,
  IncidentsKeys,
  WantedKeys,
  ProfileKeys,
  NotificationKeys,
  CommonKeys,
  ErrorKeys,
  TypedTranslationKeys
} from './generated-types';

// Export utilities
export { interpolate, validateTranslations, mapLegacyKey } from './utils';

// Export locales
export { en } from './locales/en';
export { es } from './locales/es';
export { ru } from './locales/ru';

// Export new hooks (for gradual migration)
export { useLanguage as useNewLanguage } from './hooks/useLanguage';

// Export typesafe hooks (Phase 4: Type Safety)
export { 
  useTypedLanguage,
  useAuthTranslations,
  useCommunityTranslations,
  useIncidentsTranslations,
  useWantedTranslations,
  useProfileTranslations,
  useCommonTranslations,
  useErrorTranslations,
  useTranslationValidation
} from './hooks/useTypedLanguage'; 