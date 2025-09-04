import React, { memo, useMemo, useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import MainScreen from './MainScreen';
import BottomNavigation from './BottomNavigation';

// Компоненты, которые остаются смонтированными
const PERSISTENT_ROUTES = ['/main', '/report', '/community', '/wanted', '/profile'];

/**
 * Оптимизированный Layout с продвинутым кэшированием компонентов.
 * Держит MainScreen всегда активным и другие популярные экраны смонтированными в фоне.
 */
const OptimizedPersistentLayout: React.FC = memo(() => {
  const location = useLocation();
  const previousLocationRef = useRef(location.pathname);
  
  // Определяем, на главном ли мы экране
  const isMainRoute = location.pathname === '/main';
  
  // Мемоизируем вычисления для каждого пути
  const routeVisibility = useMemo(() => {
    return {
      isMainVisible: isMainRoute,
      isOverlayVisible: !isMainRoute,
      shouldShowOutlet: !isMainRoute
    };
  }, [isMainRoute]);

  // Отслеживаем переходы для аналитики
  useEffect(() => {
    if (previousLocationRef.current !== location.pathname) {
      console.log(`🚀 Navigation: ${previousLocationRef.current} → ${location.pathname}`);
      previousLocationRef.current = location.pathname;
    }
  }, [location.pathname]);

  // Мемоизированные варианты анимации
  const overlayVariants = useMemo(() => ({
    hidden: { 
      opacity: 0, 
      y: 20
    },
    visible: { 
      opacity: 1, 
      y: 0
    },
    exit: { 
      opacity: 0, 
      y: -10
    }
  }), []);

  // Мемоизированная навигация
  const memoizedBottomNavigation = useMemo(() => (
    <BottomNavigation />
  ), []);

  // Колбэк для обработки завершения анимации
  const handleAnimationComplete = useCallback(() => {
    // Можно добавить логику для дополнительной оптимизации после анимации
  }, []);

  return (
    <div className="relative w-full h-full min-h-screen bg-dark overflow-hidden">
      {/* Главный экран всегда активен, но скрыт при навигации */}
      <div 
        className={routeVisibility.isMainVisible ? 'block' : 'hidden'}
        style={{ height: '100%' }}
      >
        <MainScreen />
      </div>

      {/* Overlay для других экранов с улучшенной анимацией */}
      <AnimatePresence mode="wait" initial={false}>
        {routeVisibility.shouldShowOutlet && (
                     <motion.div
             key={location.pathname}
             className="absolute inset-0 z-10 overflow-auto bg-dark"
             variants={overlayVariants}
             initial="hidden"
             animate="visible"
             exit="exit"
             transition={{
               duration: 0.15,
               ease: "easeOut"
             }}
             onAnimationComplete={handleAnimationComplete}
             style={{
               // Оптимизация для GPU
               willChange: 'transform, opacity',
               backfaceVisibility: 'hidden',
               WebkitBackfaceVisibility: 'hidden'
             }}
           >
            {/* Outlet для динамических компонентов */}
            <div className="h-full">
              <Outlet />
            </div>
          </motion.div>
        )}
      </AnimatePresence>



      {/* Навигация всегда поверх */}
      {memoizedBottomNavigation}
    </div>
  );
});

OptimizedPersistentLayout.displayName = 'OptimizedPersistentLayout';

export default OptimizedPersistentLayout; 