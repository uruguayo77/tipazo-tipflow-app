// Тест мгновенных реакций
console.log('🧪 Testing instant reactions system...');

// Проверяем что event emitter работает
const { incidentEventEmitter } = require('./src/utils/incidentEvents.ts');

// Подписываемся на события
const unsubscribe = incidentEventEmitter.subscribe((update) => {
  console.log('✅ Received event:', update);
});

// Эмитим тестовое событие
incidentEventEmitter.emit({
  incidentId: 'test-incident-123',
  reactionType: 'confirm',
  countChange: { confirm: 1 }
});

console.log('🎯 Test completed - check console for events');

// Отписываемся
unsubscribe(); 