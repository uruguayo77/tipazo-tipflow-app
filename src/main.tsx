// Принудительная инициализация React Context для мобильной совместимости
import React from 'react';
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log('main.tsx loading...');

// Глобальная инициализация React для совместимости с UI библиотеками
if (typeof window !== 'undefined') {
  (window as any).React = React;
}
if (typeof globalThis !== 'undefined') {
  (globalThis as any).React = React;
}

// Проверяем доступность React Context API
const checkReactAvailability = () => {
  if (typeof React === 'undefined') {
    throw new Error('React is not available');
  }
  if (typeof React.createContext !== 'function') {
    throw new Error('React.createContext is not available');
  }
  console.log('✅ React Context API is available');
};

const initApp = async () => {
  try {
    console.log('Checking React availability...');
    checkReactAvailability();
    
    console.log('Creating React root...');
    const rootElement = document.getElementById('root');
    if (!rootElement) {
      console.error('Root element not found!');
      throw new Error('Root element not found');
    }

    // Регистрируем Service Worker для мобильной оптимизации
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/mobile-sw.js', {
          scope: '/'
        });
        console.log('✅ Service Worker registered successfully');
      } catch (error) {
        console.warn('⚠️ Service Worker registration failed:', error);
      }
    }

    console.log('Root element found, rendering app...');
    const root = createRoot(rootElement);
    
    // Убираем StrictMode для мобильной совместимости
    root.render(<App />);
    
    console.log('App rendered successfully');
  } catch (error) {
    console.error('❌ App initialization failed:', error);
    // Показываем пользователю ошибку
    const rootElement = document.getElementById('root');
    if (rootElement) {
      rootElement.innerHTML = `
        <div style="
          display: flex; 
          justify-content: center; 
          align-items: center; 
          height: 100vh; 
          background: #1a1a1a; 
          color: white; 
          font-family: sans-serif;
          text-align: center;
          padding: 20px;
        ">
          <div>
            <h2>🚨 Radar - Initialization Error</h2>
            <p>Please restart the app or contact support.</p>
            <p style="font-size: 12px; opacity: 0.7;">Error: ${error.message}</p>
          </div>
        </div>
      `;
    }
  }
};

initApp();
