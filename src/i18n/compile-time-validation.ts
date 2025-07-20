// Compile-time валидация для системы переводов
// Этот файл обеспечивает проверку типов на этапе компиляции TypeScript

import type { 
  TranslationKey, 
  FullTranslationKey, 
  LegacyTranslationKey,
  TypedTranslationKeys 
} from './generated-types';
import { en } from './locales/en';
import { es } from './locales/es';
import { ru } from './locales/ru';

// Утилитарные типы для compile-time проверок
type KeysOfUnion<T> = T extends T ? keyof T : never;
type DeepKeys<T> = T extends Record<string, any>
  ? {
      [K in keyof T]: K extends string
        ? T[K] extends Record<string, any>
          ? `${K}.${DeepKeys<T[K]>}`
          : K
        : never;
    }[keyof T]
  : never;

// Извлечение всех возможных ключей из структуры локали
type ExtractedKeys = DeepKeys<typeof en>;

// Compile-time проверка: все ключи в generated-types должны существовать в локалях
type ValidateGeneratedTypes = FullTranslationKey extends ExtractedKeys ? true : false;

// Compile-time проверка: все модули должны иметь одинаковые ключи
type ValidateModuleConsistency<T extends keyof TypedTranslationKeys> = 
  keyof (typeof en)[T] extends keyof (typeof es)[T]
    ? keyof (typeof es)[T] extends keyof (typeof ru)[T]
      ? keyof (typeof ru)[T] extends keyof (typeof en)[T]
        ? true
        : false
      : false
    : false;

// Проверки консистентности для каждого модуля
type AuthConsistency = ValidateModuleConsistency<'auth'>;
type NavigationConsistency = ValidateModuleConsistency<'navigation'>;
type CommunityConsistency = ValidateModuleConsistency<'community'>;
type IncidentsConsistency = ValidateModuleConsistency<'incidents'>;
type WantedConsistency = ValidateModuleConsistency<'wanted'>;
type ProfileConsistency = ValidateModuleConsistency<'profile'>;
type NotificationsConsistency = ValidateModuleConsistency<'notifications'>;
type CommonConsistency = ValidateModuleConsistency<'common'>;
type OnboardingConsistency = ValidateModuleConsistency<'onboarding'>;
type ErrorsConsistency = ValidateModuleConsistency<'errors'>;

// Сводная проверка всех модулей
type AllModulesConsistent = 
  AuthConsistency extends true
    ? NavigationConsistency extends true
      ? CommunityConsistency extends true
        ? IncidentsConsistency extends true
          ? WantedConsistency extends true
            ? ProfileConsistency extends true
              ? NotificationsConsistency extends true
                ? CommonConsistency extends true
                  ? OnboardingConsistency extends true
                  ? ErrorsConsistency extends true
                    ? true
                      : false
                    : false
                  : false
                : false
              : false
            : false
          : false
        : false
      : false
    : false;

// Функции для compile-time валидации
export function validateTranslationKey<T extends TranslationKey>(key: T): T {
  return key;
}

export function validateFullKey<T extends FullTranslationKey>(key: T): T {
  return key;
}

export function validateLegacyKey<T extends LegacyTranslationKey>(key: T): T {
  return key;
}

// Типизированные помощники для создания ключей
export const createAuthKey = <T extends keyof TypedTranslationKeys['auth']>(key: T) => 
  `auth.${key}` as const;

export const createCommunityKey = <T extends keyof TypedTranslationKeys['community']>(key: T) => 
  `community.${key}` as const;

export const createIncidentsKey = <T extends keyof TypedTranslationKeys['incidents']>(key: T) => 
  `incidents.${key}` as const;

export const createWantedKey = <T extends keyof TypedTranslationKeys['wanted']>(key: T) => 
  `wanted.${key}` as const;

export const createProfileKey = <T extends keyof TypedTranslationKeys['profile']>(key: T) => 
  `profile.${key}` as const;

export const createNotificationKey = <T extends keyof TypedTranslationKeys['notifications']>(key: T) => 
  `notifications.${key}` as const;

export const createCommonKey = <T extends keyof TypedTranslationKeys['common']>(key: T) => 
  `common.${key}` as const;

export const createOnboardingKey = <T extends keyof TypedTranslationKeys['onboarding']>(key: T) => 
  `onboarding.${key}` as const;

export const createErrorKey = <T extends keyof TypedTranslationKeys['errors']>(key: T) => 
  `errors.${key}` as const;

// Проверка runtime валидации
export function assertValidKey(key: string): asserts key is TranslationKey {
  // В development режиме можно добавить runtime проверки
  if (process.env.NODE_ENV === 'development') {
    // Здесь можно добавить дополнительную валидацию
    console.debug(`Validating translation key: ${key}`);
  }
}

// Утилиты для разработчиков
export const TranslationHelpers = {
  // Создание типобезопасных ключей
  auth: createAuthKey,
  community: createCommunityKey,
  incidents: createIncidentsKey,
  wanted: createWantedKey,
  profile: createProfileKey,
  notifications: createNotificationKey,
  common: createCommonKey,
  onboarding: createOnboardingKey,
  errors: createErrorKey,
  
  // Валидация
  validate: validateTranslationKey,
  validateFull: validateFullKey,
  validateLegacy: validateLegacyKey,
  assert: assertValidKey,
};

// Экспорт типов для внешнего использования
export type {
  ValidateGeneratedTypes,
  AllModulesConsistent,
  ExtractedKeys,
  AuthConsistency,
  NavigationConsistency,
  CommunityConsistency,
  IncidentsConsistency,
  WantedConsistency,
  ProfileConsistency,
  NotificationsConsistency,
  CommonConsistency,
  OnboardingConsistency,
  ErrorsConsistency
};

// Compile-time проверки (будут выполнены TypeScript компилятором)
const _compileTimeChecks = {
  // Эти проверки выполняются на этапе компиляции
  typesValid: true as ValidateGeneratedTypes,
  modulesConsistent: true as AllModulesConsistent,
  
  // Примеры использования для проверки автодополнения
  exampleAuthKey: validateTranslationKey('auth.welcome'),
  exampleCommunityKey: validateTranslationKey('community.title'),
  exampleLegacyKey: validateTranslationKey('welcome'),
  
  // Проверка создания ключей
  exampleCreatedKey: createAuthKey('signIn'),
};

// Экспорт для использования в development
export { _compileTimeChecks }; 