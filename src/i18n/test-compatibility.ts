/**
 * Тестовый файл для проверки backward compatibility
 * Этот файл можно запустить для валидации работы legacy ключей
 */

import { useLanguage } from './legacy';

// Имитируем React hook вызов для тестирования
const testCompatibility = () => {
  // Это заглушка для тестирования вне React компонента
  // В реальном использовании хук будет вызываться внутри компонента
  console.log('Testing i18n compatibility...');
  
  // Список legacy ключей для тестирования
  const legacyKeys = [
    'welcome',
    'signIn', 
    'signUp',
    'home',
    'community',
    'reportIncident',
    'wantedPersons',
    'loading',
    'save',
    'cancel',
    'typeLabel',
    'dateLabel',
    'other',
    'theft'
  ];
  
  return legacyKeys;
};

// Функция для тестирования перевода ключей
export const testTranslationKeys = (t: (key: string) => string) => {
  const results: Record<string, string> = {};
  const testKeys = testCompatibility();
  
  testKeys.forEach(key => {
    results[key] = t(key);
  });
  
  return results;
};

// Валидация что все ключи имеют переводы
export const validateBackwardCompatibility = (t: (key: string) => string): boolean => {
  const results = testTranslationKeys(t);
  const failures: string[] = [];
  
  Object.entries(results).forEach(([key, translation]) => {
    // Если перевод равен ключу, значит перевод не найден
    if (translation === key) {
      failures.push(key);
    }
  });
  
  if (failures.length > 0) {
    console.error('Translation failures:', failures);
    return false;
  }
  
  console.log('✅ All legacy keys have valid translations');
  return true;
};

export default testCompatibility; 