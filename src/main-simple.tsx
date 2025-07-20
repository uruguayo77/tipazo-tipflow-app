import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

console.log('Simple main.tsx loading...');

// Простой компонент для тестирования
const SimpleApp = () => {
  console.log('SimpleApp rendering...');
  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#191E22', 
      color: 'white', 
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <h1 style={{ fontSize: '24px', marginBottom: '20px' }}>🎯 Radar App</h1>
      <p style={{ fontSize: '16px', marginBottom: '10px' }}>✅ JavaScript is working!</p>
      <p style={{ fontSize: '14px', marginBottom: '10px' }}>✅ React is rendering!</p>
      <p style={{ fontSize: '14px', marginBottom: '20px' }}>✅ Capacitor should be ready!</p>
      
      <div style={{ 
        backgroundColor: '#2a2f35', 
        padding: '15px', 
        borderRadius: '8px',
        width: '100%',
        maxWidth: '300px',
        textAlign: 'center'
      }}>
        <p style={{ fontSize: '12px', margin: '0' }}>
          This is a simplified version to test basic functionality.
        </p>
      </div>
    </div>
  );
};

console.log('Creating React root...');
const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error('Root element not found!');
  throw new Error('Root element not found');
}

console.log('Root element found, rendering simple app...');
createRoot(rootElement).render(
  <StrictMode>
    <SimpleApp />
  </StrictMode>,
)
console.log('Simple app rendered successfully'); 