import { useState, useEffect, useCallback } from 'react';
import { SupportedLanguage, LanguageConfig } from '../types';
import { en } from '../locales/en';
import { es } from '../locales/es';
import { ru } from '../locales/ru';
import { interpolate, mapLegacyKey } from '../utils';
import { legacyKeyMapping } from '../legacy';

// Поддержка всех языков с правильными переводами
const translations = {
  en,
  es, // Правильные испанские переводы
  ru, // Полная поддержка русского языка
};

export const useLanguage = (): LanguageConfig => {
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  useEffect(() => {
    const savedLanguage = localStorage.getItem('language') as SupportedLanguage;
    if (savedLanguage && ['en', 'es', 'ru'].includes(savedLanguage)) {
      setLanguage(savedLanguage);
    }
  }, []);

  const handleSetLanguage = useCallback((newLanguage: string) => {
    if (['en', 'es', 'ru'].includes(newLanguage)) {
      setLanguage(newLanguage as SupportedLanguage);
      localStorage.setItem('language', newLanguage);
    }
  }, []);

  const t = useCallback((key: string, options?: Record<string, string | number>): string => {
    const locale = translations[language];
    
    // 1. Проверяем прямое соответствие в legacy mapping
    if (legacyKeyMapping[key]) {
      const mappedKey = legacyKeyMapping[key];
      const [moduleName, moduleKey] = mappedKey.split('.');
      const module = locale[moduleName as keyof typeof locale];
      
      if (module && module[moduleKey]) {
        return interpolate(module[moduleKey], options);
      }
    }
    
    // 2. Пытаемся найти ключ как есть (новый формат module.key)
    if (key.includes('.')) {
      const [moduleName, ...keyParts] = key.split('.');
      const moduleKey = keyParts.join('.');
      const module = locale[moduleName as keyof typeof locale];
      
      if (module && module[moduleKey]) {
        return interpolate(module[moduleKey], options);
      }
    }
    
    // 3. Автоматический маппинг через утилиту
    const autoMappedKey = mapLegacyKey(key);
    if (autoMappedKey !== `common.${key}`) {
      const [moduleName, moduleKey] = autoMappedKey.split('.');
      const module = locale[moduleName as keyof typeof locale];
      
      if (module && module[moduleKey]) {
        return interpolate(module[moduleKey], options);
      }
    }
    
    // 4. Пытаемся найти в common модуле напрямую
    if (locale.common[key]) {
      return interpolate(locale.common[key], options);
    }
    
    // 5. Ищем во всех модулях (для полной backward compatibility)
    for (const moduleName of Object.keys(locale)) {
      const module = locale[moduleName as keyof typeof locale];
      if (module && module[key]) {
        return interpolate(module[key], options);
      }
    }
    
    // 6. Возвращаем ключ как есть, если перевод не найден
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[i18n] Translation not found: ${key} for language: ${language}`);
    }
    return key;
  }, [language]);

  return {
    language,
    setLanguage: handleSetLanguage,
    t,
  };
}; 