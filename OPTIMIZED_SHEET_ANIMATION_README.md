# Улучшенная логика управления шторкой с Anime.js

## Проблема
Пользователь хотел, чтобы шторка на главном экране **точно повторяла движение пальца** без резких движений, отскоков и рывков. Нужно было обеспечить **естественное поведение** как в нативных приложениях.

## Решение
Интегрирована библиотека **anime.js v4** для максимально плавного управления анимациями шторки.

### Ключевые улучшения:

#### 1. **Точное следование за жестом**
```typescript
const handleSheetDrag = (event: any, info: PanInfo) => {
  // Останавливаем любую активную анимацию
  if (currentAnimeRef.current) {
    currentAnimeRef.current.pause();
    currentAnimeRef.current = null;
  }

  const currentY = info.offset.y;
  const constrainedY = Math.max(0, Math.min(300, currentY));
  
  // Мгновенное обновление позиции без задержек
  sheetY.set(constrainedY);
};
```

#### 2. **Плавная анимация с anime.js**
```typescript
const animateSheetToPosition = (targetY: number, duration: number = 400) => {
  const currentY = sheetY.get();
  const animationTarget = { y: currentY };
  
  currentAnimeRef.current = animate(animationTarget, {
    y: targetY,
    duration: duration,
    easing: 'easeOutCubic', // Плавная кривая
    update: () => {
      sheetY.set(animationTarget.y);
    },
    complete: () => {
      currentAnimeRef.current = null;
    }
  });
};
```

#### 3. **Умное завершение жестов с защитой от случайных касаний**
```typescript
const handleSheetDragEnd = (event: any, info: PanInfo) => {
  const currentY = sheetY.get(); // Используем актуальную позицию
  const velocity = info.velocity.y;
  const dragDistance = Math.abs(info.offset.y);
  
  let targetY: number;
  let animationDuration: number;
  
  // Защита от случайных касаний - требуем минимальное движение
  if (dragDistance < 30) {
    // Возвращаем в исходное состояние при малом движении
    targetY = isBottomSheetOpen ? 0 : 300;
    animationDuration = 200;
  } else {
    // Адаптивная скорость анимации на основе скорости жеста
    if (Math.abs(velocity) > 800) {
      targetY = velocity > 0 ? 300 : 0;
      animationDuration = Math.max(200, 400 - Math.abs(velocity) * 0.1);
    } else {
      targetY = currentY > 150 ? 300 : 0;
      animationDuration = 350;
    }
  }
  
  // Обновляем состояние только при реальном изменении
  const shouldOpen = targetY === 0;
  if (shouldOpen !== isBottomSheetOpen) {
    setIsBottomSheetOpen(shouldOpen);
  }
  
  animateSheetToPosition(targetY, animationDuration);
};
```

## Технические особенности

### **Framer Motion + Anime.js**
- **Framer Motion** - для обработки жестов и мгновенного отслеживания
- **Anime.js** - для плавных анимаций завершения

### **Оптимизированные настройки:**
```typescript
// Motion.div настройки
dragElastic={0}           // Убираем эластичность
dragMomentum={false}      // Отключаем momentum
dragConstraints={{ top: 0, bottom: 300 }}

// Anime.js настройки  
easing: 'easeOutCubic'    // iOS-подобная кривая
duration: 200-400ms       // Адаптивная длительность
```

### **Управление состоянием:**
- Автоматическая остановка предыдущих анимаций
- Синхронизация `isBottomSheetOpen` с позицией
- Плавные переходы между состояниями

## Результат

### ✅ **Что достигнуто:**
1. **Точное следование** - шторка движется строго по пальцу
2. **Нет отскоков** - убрана эластичность и momentum
3. **Плавные переходы** - anime.js обеспечивает естественные анимации
4. **Адаптивная скорость** - быстрые жесты = быстрые анимации
5. **Стабильность** - нет конфликтов между анимациями
6. **Защита от случайных касаний** - минимальный порог движения 30px
7. **Устранение отстрелов** - состояние не меняется во время перетаскивания

### 🎯 **Поведение как в нативных приложениях:**
- Мгновенная реакция на касание
- Плавное следование за жестом
- Естественное завершение движения
- Предсказуемое поведение

### 📱 **Оптимизация для мобильных:**
- Минимальные задержки
- Эффективное использование ресурсов
- Совместимость с touch-событиями

## Использование

Шторка теперь работает **интуитивно**:
- Ведите пальцем - шторка следует точно
- Быстрый свайп вверх - мгновенное открытие
- Быстрый свайп вниз - мгновенное закрытие
- Медленное движение - плавное позиционирование

**Никаких резких движений, отскоков или рывков!** 🎉 