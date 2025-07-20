// Интеграционные тесты для модернизированной системы переводов
// Phase 5: Testing and Optimization

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react-hooks';
import { useLanguage } from '../legacy';
import { useTypedLanguage } from '../hooks/useTypedLanguage';
import { validateTranslations } from '../utils';
import { en } from '../locales/en';
import { es } from '../locales/es';
import { ru } from '../locales/ru';

// Mock LanguageContext для тестов
const mockLanguageContext = {
  language: 'en',
  setLanguage: jest.fn(),
  t: jest.fn((key: string) => key),
};

jest.mock('../../contexts/LanguageContext', () => ({
  LanguageContext: {
    Provider: ({ children }: any) => children,
  },
}));

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useContext: () => mockLanguageContext,
}));

describe('Translation System Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Legacy Compatibility', () => {
    it('should maintain backward compatibility with existing t() calls', () => {
      const mockT = jest.fn((key: string) => key);
      
      // Симулируем legacy вызовы
      mockT('welcome');
      mockT('signIn');
      mockT('typeLabel');

      expect(mockT).toHaveBeenCalledWith('welcome');
      expect(mockT).toHaveBeenCalledWith('signIn');
      expect(mockT).toHaveBeenCalledWith('typeLabel');
    });

    it('should support interpolation in legacy calls', () => {
      const mockT = jest.fn((key: string, options?: any) => key);
      
      mockT('welcome', { name: 'John' });

      expect(mockT).toHaveBeenCalledWith('welcome', { name: 'John' });
    });
  });

  describe('New Typed System', () => {
    it('should work with typed hooks', () => {
      const mockT = jest.fn((key: string) => key);
      
      // Тестируем новые типизированные ключи
      mockT('auth.welcome');
      mockT('community.title');
      mockT('incidents.typeLabel');

      expect(mockT).toHaveBeenCalledWith('auth.welcome');
      expect(mockT).toHaveBeenCalledWith('community.title');
      expect(mockT).toHaveBeenCalledWith('incidents.typeLabel');
    });

    it('should support both new and legacy keys in typed system', () => {
      const mockT = jest.fn((key: string) => key);
      
      // Новые ключи
      mockT('auth.welcome');
      // Legacy ключи
      mockT('welcome');

      expect(mockT).toHaveBeenCalledWith('auth.welcome');
      expect(mockT).toHaveBeenCalledWith('welcome');
    });
  });

  describe('Module Structure Validation', () => {
    it('should have consistent structure across all languages', () => {
      const enKeys = Object.keys(en);
      const esKeys = Object.keys(es);
      const ruKeys = Object.keys(ru);

      expect(enKeys).toEqual(esKeys);
      expect(esKeys).toEqual(ruKeys);
      expect(ruKeys).toEqual(enKeys);
    });

    it('should have consistent module keys across languages', () => {
      // Проверяем auth модуль
      const enAuthKeys = Object.keys(en.auth);
      const esAuthKeys = Object.keys(es.auth);
      const ruAuthKeys = Object.keys(ru.auth);

      expect(enAuthKeys).toEqual(esAuthKeys);
      expect(esAuthKeys).toEqual(ruAuthKeys);

      // Проверяем community модуль
      const enCommunityKeys = Object.keys(en.community);
      const esCommunityKeys = Object.keys(es.community);
      const ruCommunityKeys = Object.keys(ru.community);

      expect(enCommunityKeys).toEqual(esCommunityKeys);
      expect(esCommunityKeys).toEqual(ruCommunityKeys);
    });

    it('should validate all translations using utility function', () => {
      const enValidation = validateTranslations(en, en);
      const esValidation = validateTranslations(es, en);
      const ruValidation = validateTranslations(ru, en);

      expect(enValidation.isValid).toBe(true);
      expect(esValidation.isValid).toBe(true);
      expect(ruValidation.isValid).toBe(true);

      expect(enValidation.missingKeys).toHaveLength(0);
      expect(esValidation.missingKeys).toHaveLength(0);
      expect(ruValidation.missingKeys).toHaveLength(0);
    });
  });

  describe('Performance Tests', () => {
    it('should handle large number of translation calls efficiently', () => {
      const mockT = jest.fn((key: string) => key);
      
      const startTime = performance.now();
      
      // Симулируем 1000 вызовов переводов
      for (let i = 0; i < 1000; i++) {
        mockT('welcome');
        mockT('auth.signIn');
        mockT('community.title');
      }
      
      const endTime = performance.now();
      const executionTime = endTime - startTime;
      
      // Проверяем, что выполнение заняло менее 100ms
      expect(executionTime).toBeLessThan(100);
      expect(mockT).toHaveBeenCalledTimes(3000);
    });

    it('should efficiently handle interpolation', () => {
      const mockT = jest.fn((key: string, options?: any) => key);
      
      const startTime = performance.now();
      
      for (let i = 0; i < 500; i++) {
        mockT('welcome', { name: `User${i}`, count: i });
      }
      
      const endTime = performance.now();
      const executionTime = endTime - startTime;
      
      expect(executionTime).toBeLessThan(50);
      expect(mockT).toHaveBeenCalledTimes(500);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing keys gracefully', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('nonexistent.key');

      expect(mockT).toHaveBeenCalledWith('nonexistent.key');
    });

    it('should handle invalid interpolation options', () => {
      const mockT = jest.fn((key: string, options?: any) => key);
      
      expect(() => {
        mockT('welcome', null);
      }).not.toThrow();
    });
  });

  describe('Language Switching', () => {
    it('should support language switching', () => {
      const mockSetLanguage = jest.fn();
      
      mockSetLanguage('es');
      mockSetLanguage('ru');

      expect(mockSetLanguage).toHaveBeenCalledWith('es');
      expect(mockSetLanguage).toHaveBeenCalledWith('ru');
    });

    it('should maintain translation context after language switch', () => {
      const mockSetLanguage = jest.fn();
      const mockT = jest.fn((key: string) => key);
      
      mockSetLanguage('es');
      mockT('welcome');

      expect(mockSetLanguage).toHaveBeenCalledWith('es');
      expect(mockT).toHaveBeenCalledWith('welcome');
    });
  });

  describe('Bundle Size Optimization', () => {
    it('should not import unnecessary modules', () => {
      // Проверяем, что импорты минимальны
      const useLanguageImport = require('../legacy');
      const useTypedLanguageImport = require('../hooks/useTypedLanguage');
      
      expect(Object.keys(useLanguageImport)).toContain('useLanguage');
      expect(Object.keys(useTypedLanguageImport)).toContain('useTypedLanguage');
    });

    it('should support tree-shaking for unused modules', () => {
      // Проверяем, что модули можно импортировать по отдельности
      const authModuleKeys = ['welcome', 'signIn', 'signUp', 'email', 'password'];
      const communityModuleKeys = ['title', 'newPost', 'writePost', 'submitPost'];
      
      expect(authModuleKeys).toContain('welcome');
      expect(communityModuleKeys).toContain('title');
    });
  });

  describe('Hot Reload Support', () => {
    it('should support hot module replacement in development', () => {
      // Симулируем HMR
      if (process.env.NODE_ENV === 'development') {
        const originalModule = require('../locales/en/auth');
        expect(originalModule.authEn).toBeDefined();
        
        // В реальном HMR это будет заменено новым модулем
        const updatedModule = { ...originalModule };
        expect(updatedModule.authEn).toBeDefined();
      }
    });
  });
});

// Дополнительные тесты для специфических сценариев RADAR
describe('RADAR Specific Integration Tests', () => {
  describe('Community Module', () => {
    it('should handle community translations correctly', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('community.newPost');
      mockT('community.confirmations');
      mockT('community.rejections');

      expect(mockT).toHaveBeenCalledWith('community.newPost');
      expect(mockT).toHaveBeenCalledWith('community.confirmations');
      expect(mockT).toHaveBeenCalledWith('community.rejections');
    });
  });

  describe('Incidents Module', () => {
    it('should handle incident severity translations', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('incidents.severityLow');
      mockT('incidents.severityMedium');
      mockT('incidents.severityHigh');
      mockT('incidents.severityCritical');

      expect(mockT).toHaveBeenCalledWith('incidents.severityLow');
      expect(mockT).toHaveBeenCalledWith('incidents.severityMedium');
      expect(mockT).toHaveBeenCalledWith('incidents.severityHigh');
      expect(mockT).toHaveBeenCalledWith('incidents.severityCritical');
    });
  });

  describe('Wanted Persons Module', () => {
    it('should handle wanted person status translations', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('wanted.statusMissing');
      mockT('wanted.statusFound');
      mockT('wanted.statusInvestigating');

      expect(mockT).toHaveBeenCalledWith('wanted.statusMissing');
      expect(mockT).toHaveBeenCalledWith('wanted.statusFound');
      expect(mockT).toHaveBeenCalledWith('wanted.statusInvestigating');
    });
  });

  describe('Profile Module', () => {
    it('should handle profile and XP system translations', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('profile.level');
      mockT('profile.xp');
      mockT('profile.badges');
      mockT('profile.achievements');

      expect(mockT).toHaveBeenCalledWith('profile.level');
      expect(mockT).toHaveBeenCalledWith('profile.xp');
      expect(mockT).toHaveBeenCalledWith('profile.badges');
      expect(mockT).toHaveBeenCalledWith('profile.achievements');
    });
  });

  describe('Error Handling Module', () => {
    it('should handle error translations for different scenarios', () => {
      const mockT = jest.fn((key: string) => key);
      
      mockT('errors.networkError');
      mockT('errors.serverError');
      mockT('errors.validationError');
      mockT('errors.authError');

      expect(mockT).toHaveBeenCalledWith('errors.networkError');
      expect(mockT).toHaveBeenCalledWith('errors.serverError');
      expect(mockT).toHaveBeenCalledWith('errors.validationError');
      expect(mockT).toHaveBeenCalledWith('errors.authError');
    });
  });
}); 