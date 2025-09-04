import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { LanguageProvider } from "./contexts/LanguageContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AppStateProvider } from "./contexts/AppStateContext";
import { TransitionSpinner } from "./components/ui/transition-spinner";
import SplashScreen from "./components/SplashScreen";
import AuthScreen from "./components/AuthScreen";
import NotFound from "./pages/NotFound";
import OptimizedPersistentLayout from "./components/OptimizedPersistentLayout";
import OnboardingMinimal from "./components/onboarding/OnboardingMinimal";
import OnboardingWrapper from "./components/OnboardingWrapper";
import { useEffect, lazy, Suspense, memo, useMemo } from 'react';
import { 
  useNavigationTracking, 
  recordNavigation, 
  initializePreloader,
  getPreloadedComponent 
} from "./utils/componentPreloader";

const queryClient = new QueryClient();

// Динамические импорты для оптимизации
const MainScreen = lazy(() => import('./components/MainScreen'));
const ReportScreen = lazy(() => import('./components/ReportScreen'));
const ProfileScreen = lazy(() => import('./components/ProfileScreen'));
const WantedScreen = lazy(() => import('./components/WantedScreen'));
const CommunityScreen = lazy(() => import('./components/CommunityScreen'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const FriendsScreen = lazy(() => import('./components/FriendsScreen'));

// Компонент для защиты маршрутов
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <TransitionSpinner />;
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
};

// Компонент для маршрутов только для неавторизованных пользователей
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <TransitionSpinner />;
  }
  
  return !user ? <>{children}</> : <Navigate to="/main" replace />;
};

// Оптимизированный компонент загрузки с предзагрузкой
const OptimizedLazyLoader = memo(({ children, route }: { children: React.ReactNode; route: string }) => {
  const location = useLocation();
  
  // Записываем переход между экранами для анализа
  useEffect(() => {
    const currentPath = location.pathname;
    if (currentPath !== route) {
      recordNavigation(currentPath, route);
    }
  }, [location.pathname, route]);

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <TransitionSpinner />
      </div>
    }>
      {children}
    </Suspense>
  );
});

// Мемоизированный компонент загрузки для базовых случаев
const LazyLoader = memo(({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={
    <div className="min-h-screen bg-dark flex items-center justify-center">
      <TransitionSpinner />
    </div>
  }>
    {children}
  </Suspense>
));

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={
      <PublicRoute>
        <SplashScreen />
      </PublicRoute>
    } />
    <Route path="/auth" element={
      <PublicRoute>
        <AuthScreen />
      </PublicRoute>
    } />
    {/* Онбординг для аутентифицированных пользователей */}
    <Route path="/onboarding" element={
      <ProtectedRoute>
        <OnboardingMinimal />
      </ProtectedRoute>
    } />
    {/* Все защищённые маршруты живут внутри PersistentLayout */}
    <Route element={
      <ProtectedRoute>
        <OnboardingWrapper>
          <OptimizedPersistentLayout />
        </OnboardingWrapper>
      </ProtectedRoute>
    }>
      <Route path="/main" element={
        <OptimizedLazyLoader route="/main">
          <MainScreen />
        </OptimizedLazyLoader>
      } />
      <Route path="/report" element={
        <OptimizedLazyLoader route="/report">
          <ReportScreen />
        </OptimizedLazyLoader>
      } />
      <Route path="/wanted" element={
        <OptimizedLazyLoader route="/wanted">
          <WantedScreen />
        </OptimizedLazyLoader>
      } />
      <Route path="/community" element={
        <OptimizedLazyLoader route="/community">
          <CommunityScreen />
        </OptimizedLazyLoader>
      } />
      <Route path="/notifications" element={
        <OptimizedLazyLoader route="/notifications">
          <NotificationsPage />
        </OptimizedLazyLoader>
      } />
      <Route path="/friends" element={
        <OptimizedLazyLoader route="/friends">
          <FriendsScreen />
        </OptimizedLazyLoader>
      } />
      <Route path="/profile" element={
        <OptimizedLazyLoader route="/profile">
          <ProfileScreen />
        </OptimizedLazyLoader>
      } />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
);

// Оптимизированный QueryClient с агрессивным кэшированием
const optimizedQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 минут - данные считаются свежими
      gcTime: 10 * 60 * 1000, // 10 минут - время хранения в кэше
      retry: 1, // Меньше попыток для быстрого отказа
      refetchOnWindowFocus: false, // Не перезагружаем при фокусе окна
      refetchOnMount: false, // Не перезагружаем при монтировании если есть кэш
    },
    mutations: {
      retry: 1,
    },
  },
});

// Мемоизированные компоненты для предотвращения лишних рендеров
const MemoizedLanguageProvider = memo(LanguageProvider);
const MemoizedAuthProvider = memo(AuthProvider);
const MemoizedAppStateProvider = memo(AppStateProvider);
const MemoizedTooltipProvider = memo(TooltipProvider);

const App = memo(() => {
  console.log('App component initializing...');
  
  // Дополнительная проверка React Context в компоненте
  if (!React.createContext) {
    console.error('React.createContext is not available in App component');
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#1a1a1a',
        color: 'white',
        fontFamily: 'sans-serif',
        textAlign: 'center',
        padding: '20px'
      }}>
        <div>
          <h2>🚨 Radar - Context Error</h2>
          <p>React Context is not available</p>
          <p style={{ fontSize: '12px', opacity: 0.7 }}>Please restart the app</p>
        </div>
      </div>
    );
  }
  
  useEffect(() => {
    console.log('App useEffect running...');
    
    // Инициализируем предзагрузчик компонентов
    initializePreloader('/main');
    
    // Убираем автоматическую инициализацию push уведомлений
    // Теперь они будут запрашиваться только при нажатии кнопки в onboarding
  }, []);

  // Мемоизируем структуру провайдеров
  const providers = useMemo(() => (
    <QueryClientProvider client={optimizedQueryClient}>
      <MemoizedLanguageProvider>
        <MemoizedAuthProvider>
          <MemoizedAppStateProvider>
            <MemoizedTooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </MemoizedTooltipProvider>
          </MemoizedAppStateProvider>
        </MemoizedAuthProvider>
      </MemoizedLanguageProvider>
    </QueryClientProvider>
  ), []);

  console.log('App component rendering...');
  return (
    <div className="min-h-screen bg-dark">
      {providers}
    </div>
  );
});

export default App;
