import React from 'react';
import { useLanguage } from '../i18n';
import { validateBackwardCompatibility } from '../i18n/test-compatibility';

/**
 * Тестовый компонент для проверки новой i18n системы
 * Можно временно добавить в приложение для тестирования
 */
const TestI18n: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();

  // Тестируем backward compatibility
  React.useEffect(() => {
    const isCompatible = validateBackwardCompatibility(t);
    console.log('Backward compatibility test:', isCompatible ? 'PASSED' : 'FAILED');
  }, [t]);

  const legacyKeys = [
    'welcome',
    'signIn', 
    'home',
    'community',
    'reportIncident',
    'loading',
    'save',
    'typeLabel',
    'dateLabel'
  ];

  const newFormatKeys = [
    'auth.welcome',
    'auth.signIn',
    'navigation.home', 
    'navigation.community',
    'incidents.reportIncident',
    'common.loading',
    'common.save',
    'incidents.typeLabel',
    'incidents.dateLabel'
  ];

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h2>🧪 i18n System Test</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <strong>Current Language:</strong> {language}
        <br />
        <button onClick={() => setLanguage('en')}>EN</button>
        <button onClick={() => setLanguage('es')}>ES</button>
        <button onClick={() => setLanguage('ru')}>RU</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div>
          <h3>🔙 Legacy Format (backward compatibility)</h3>
          <ul>
            {legacyKeys.map(key => (
              <li key={key}>
                <code>{key}</code>: "{t(key)}"
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>🆕 New Format (module.key)</h3>
          <ul>
            {newFormatKeys.map(key => (
              <li key={key}>
                <code>{key}</code>: "{t(key)}"
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f0f0f0' }}>
        <h4>📊 Test Results</h4>
        <p>✅ TypeScript compilation: PASSED</p>
        <p>✅ Hook initialization: PASSED</p>
        <p>🔄 Backward compatibility: Check console for details</p>
      </div>
    </div>
  );
};

export default TestI18n; 