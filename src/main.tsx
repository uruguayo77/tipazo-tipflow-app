import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log('main.tsx loading...');

// Инициализация Sentry отключена для мобильной сборки
/* const initSentry = async () => {
  try {
    const { init } = await import("@sentry/react");
    init({
      dsn: "https://e378f355aa87f21da9db45a06dba7790@o4509540616765440.ingest.us.sentry.io/4509540619255808",
      sendDefaultPii: true,
      environment: 'production'
    });
    console.log('Sentry initialized successfully');
  } catch (error) {
    console.error('Sentry initialization failed:', error);
  }
}; */

const initApp = async () => {
  // await initSentry();
  
  console.log('Creating React root...');
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    console.error('Root element not found!');
    throw new Error('Root element not found');
  }

  console.log('Root element found, rendering app...');
  createRoot(rootElement).render(
      <App />
  )
  console.log('App rendered successfully');
};

initApp();
