import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import MainScreen from './MainScreen';
import BottomNavigation from './BottomNavigation';
import LanguageToggle from './LanguageToggle';

/**
 * Layout, который всегда держит MainScreen смонтированным.
 * Другие экраны рендерятся поверх через <Outlet />.
 */
const PersistentLayout: React.FC = () => {
  const location = useLocation();

  // Вычисляем, на главном ли мы экране (тогда Outlet рендерит пустой div)
  const isMainRoute = location.pathname === '/main';

  return (
    <div className="relative w-full h-full min-h-screen bg-dark">
      {/* Карта и все сервисы остаются активными */}
      <MainScreen />

      {/* Другие экраны */}
      <div
        className={
          isMainRoute
            ? 'hidden' // На /main ничего не показываем
            : 'absolute inset-0 z-10 overflow-auto bg-dark'
        }
      >
        <Outlet />
      </div>

      {/* Навигация — поверх всего */}
      <div className="absolute bottom-0 left-0 right-0 z-20">
        <BottomNavigation />
      </div>
    </div>
  );
};

export default PersistentLayout; 