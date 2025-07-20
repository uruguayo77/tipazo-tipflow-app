// Простой тест обновления реакций
console.log('🧪 Testing reaction updates...');

// Добавляем тестовую кнопку в DOM
const testButton = document.createElement('button');
testButton.innerText = '🧪 Test Reaction Update';
testButton.style.position = 'fixed';
testButton.style.top = '10px';
testButton.style.right = '10px';
testButton.style.zIndex = '9999';
testButton.style.padding = '10px';
testButton.style.backgroundColor = '#007bff';
testButton.style.color = 'white';
testButton.style.border = 'none';
testButton.style.borderRadius = '5px';
testButton.style.cursor = 'pointer';

testButton.onclick = () => {
  console.log('🎯 Test button clicked!');
  
  // Проверяем наличие глобальных функций
  if (window.incidentEventEmitter) {
    console.log('✅ Event emitter found');
    window.incidentEventEmitter.emit({
      incidentId: 'test-incident-123',
      reactionType: 'confirm',
      countChange: { confirm: 1 }
    });
  } else {
    console.log('❌ Event emitter not found');
  }
};

document.body.appendChild(testButton);
console.log('✅ Test button added to page'); 