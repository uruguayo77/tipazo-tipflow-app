import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { SupportedLanguage, LanguageConfig } from '../types';
import { useLanguage as useLanguageHook } from '../hooks/useLanguage';

/**
 * Context для новой системы переводов
 * Обеспечивает backward compatibility с существующим LanguageContext
 */
const NewLanguageContext = createContext<LanguageConfig | undefined>(undefined);

export const useLanguageContext = () => {
  const context = useContext(NewLanguageContext);
  if (!context) {
    throw new Error('useLanguageContext must be used within a NewLanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

/**
 * Новый LanguageProvider
 * Может работать параллельно с существующим или заменить его
 */
export const NewLanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const languageConfig = useLanguageHook();

  return (
    <NewLanguageContext.Provider value={languageConfig}>
      {children}
    </NewLanguageContext.Provider>
  );
};

/**
 * Legacy LanguageProvider wrapper
 * Для полной замены существующего LanguageProvider
 */
export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  return <NewLanguageProvider>{children}</NewLanguageProvider>;
}; 