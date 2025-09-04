/**
 * 🚀 Интеллектуальная предзагрузка компонентов
 * Предсказывает и предзагружает компоненты на основе поведения пользователя
 */

import { ComponentType, lazy } from 'react';

// Статистика переходов пользователя
interface NavigationStats {
  from: string;
  to: string;
  count: number;
  lastUsed: number;
}

// Кэш предзагруженных компонентов
const componentCache = new Map<string, Promise<{ default: ComponentType<any> }>>();
const navigationStats: NavigationStats[] = [];

/**
 * Получение статистики навигации из localStorage
 */
const getNavigationStats = (): NavigationStats[] => {
  try {
    const stored = localStorage.getItem('navigation_stats');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

/**
 * Сохранение статистики навигации
 */
const saveNavigationStats = (stats: NavigationStats[]) => {
  try {
    // Оставляем только последние 100 записей
    const recentStats = stats.slice(-100);
    localStorage.setItem('navigation_stats', JSON.stringify(recentStats));
  } catch (error) {
    console.warn('Failed to save navigation stats:', error);
  }
};

/**
 * Запись перехода между экранами
 */
export const recordNavigation = (from: string, to: string) => {
  const stats = getNavigationStats();
  const existing = stats.find(s => s.from === from && s.to === to);
  
  if (existing) {
    existing.count++;
    existing.lastUsed = Date.now();
  } else {
    stats.push({
      from,
      to,
      count: 1,
      lastUsed: Date.now()
    });
  }
  
  saveNavigationStats(stats);
  
  // Предзагружаем наиболее вероятные следующие экраны
  preloadLikelyScreens(to);
};

/**
 * Предсказание следующих экранов на основе истории
 */
const predictNextScreens = (currentScreen: string): string[] => {
  const stats = getNavigationStats();
  
  // Находим все переходы с текущего экрана
  const transitions = stats.filter(s => s.from === currentScreen);
  
  // Сортируем по популярности и свежести
  const sortedTransitions = transitions
    .sort((a, b) => {
      const aScore = a.count * 0.7 + (Date.now() - a.lastUsed) / (1000 * 60 * 60 * 24) * 0.3;
      const bScore = b.count * 0.7 + (Date.now() - b.lastUsed) / (1000 * 60 * 60 * 24) * 0.3;
      return bScore - aScore;
    })
    .slice(0, 2); // Берем только 2 наиболее вероятных

  return sortedTransitions.map(t => t.to);
};

/**
 * Определение компонента по роуту
 */
const getComponentByRoute = (route: string): (() => Promise<{ default: ComponentType<any> }>) | null => {
  switch (route) {
    case '/main':
      return () => import('../components/MainScreen');
    case '/report':
      return () => import('../components/ReportScreen');
    case '/community':
      return () => import('../components/CommunityScreen');
    case '/wanted':
      return () => import('../components/WantedScreen');
    case '/profile':
      return () => import('../components/ProfileScreen');
    case '/friends':
      return () => import('../components/FriendsScreen');
    case '/notifications':
      return () => import('../pages/NotificationsPage');
    default:
      return null;
  }
};

/**
 * Предзагрузка компонента
 */
const preloadComponent = (route: string) => {
  if (componentCache.has(route)) {
    return; // Уже предзагружен
  }

  const componentLoader = getComponentByRoute(route);
  if (!componentLoader) {
    return;
  }

  console.log(`🚀 Preloading component for route: ${route}`);
  const componentPromise = componentLoader();
  componentCache.set(route, componentPromise);

  // Предзагружаем в фоне без блокировки UI
  componentPromise.catch(error => {
    console.warn(`Failed to preload component for ${route}:`, error);
    componentCache.delete(route); // Удаляем из кэша при ошибке
  });
};

/**
 * Предзагрузка наиболее вероятных экранов
 */
const preloadLikelyScreens = (currentScreen: string) => {
  const likelyScreens = predictNextScreens(currentScreen);
  
  // Добавляем статические предсказания для новых пользователей
  const defaultPreloads = getDefaultPreloads(currentScreen);
  const screensToPreload = [...new Set([...likelyScreens, ...defaultPreloads])];
  
  screensToPreload.forEach(screen => {
    // Предзагружаем с небольшой задержкой, чтобы не мешать текущей навигации
    setTimeout(() => preloadComponent(screen), 100);
  });
};

/**
 * Статические предсказания для новых пользователей
 */
const getDefaultPreloads = (currentRoute: string): string[] => {
  switch (currentRoute) {
    case '/main':
      return ['/report', '/community']; // Чаще всего переходят к отчетам или сообществу
    case '/report':
      return ['/main']; // Возвращаются на карту
    case '/community':
      return ['/friends', '/profile']; // Ищут друзей или заходят в профиль
    case '/wanted':
      return ['/main']; // Возвращаются на карту
    case '/profile':
      return ['/main', '/friends']; // Переходят к друзьям или на карту
    case '/friends':
      return ['/profile', '/community']; // Переходят в профиль или сообщество
    case '/notifications':
      return ['/main']; // Возвращаются на карту
    default:
      return ['/main']; // По умолчанию предзагружаем главный экран
  }
};

/**
 * Инициализация предзагрузчика
 */
export const initializePreloader = (currentRoute: string) => {
  // Предзагружаем компоненты при старте приложения
  preloadLikelyScreens(currentRoute);
  
  // Предзагружаем критичные компоненты в idle time
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => {
      const criticalRoutes = ['/main', '/report'];
      criticalRoutes.forEach(route => {
        if (!componentCache.has(route)) {
          preloadComponent(route);
        }
      });
    });
  }
};

/**
 * Получение предзагруженного компонента
 */
export const getPreloadedComponent = (route: string) => {
  return componentCache.get(route);
};

/**
 * Очистка кэша (для освобождения памяти)
 */
export const clearComponentCache = () => {
  componentCache.clear();
};

/**
 * Хук для отслеживания навигации
 */
export const useNavigationTracking = () => {
  return {
    recordNavigation,
    initializePreloader,
    getPreloadedComponent,
    clearComponentCache
  };
}; 