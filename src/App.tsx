import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "./contexts/LanguageContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AppStateProvider } from "./contexts/AppStateContext";
import { TransitionSpinner } from "./components/ui/transition-spinner";
import SplashScreen from "./components/SplashScreen";
import AuthScreen from "./components/AuthScreen";
import NotFound from "./pages/NotFound";
import PersistentLayout from "./components/PersistentLayout";
import OnboardingMinimal from "./components/onboarding/OnboardingMinimal";
import OnboardingWrapper from "./components/OnboardingWrapper";
import { useEffect, lazy, Suspense } from 'react';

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

// Компонент загрузки для lazy компонентов
const LazyLoader = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<TransitionSpinner />}>
    {children}
  </Suspense>
);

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
          <PersistentLayout />
        </OnboardingWrapper>
      </ProtectedRoute>
    }>
      <Route path="/main" element={
        <LazyLoader>
          <MainScreen />
        </LazyLoader>
      } />
      <Route path="/report" element={
        <LazyLoader>
          <ReportScreen />
        </LazyLoader>
      } />
      <Route path="/wanted" element={
        <LazyLoader>
          <WantedScreen />
        </LazyLoader>
      } />
      <Route path="/community" element={
        <LazyLoader>
          <CommunityScreen />
        </LazyLoader>
      } />
      <Route path="/notifications" element={
        <LazyLoader>
          <NotificationsPage />
        </LazyLoader>
      } />
      <Route path="/friends" element={
        <LazyLoader>
          <FriendsScreen />
        </LazyLoader>
      } />
      <Route path="/profile" element={
        <LazyLoader>
          <ProfileScreen />
        </LazyLoader>
      } />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => {
  console.log('App component initializing...');
  
  useEffect(() => {
    console.log('App useEffect running...');
    // Убираем автоматическую инициализацию push уведомлений
    // Теперь они будут запрашиваться только при нажатии кнопки в onboarding
  }, []);

  console.log('App component rendering...');
  return (
    <div className="min-h-screen bg-dark">
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <AuthProvider>
            <AppStateProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <AppRoutes />
                </BrowserRouter>
              </TooltipProvider>
            </AppStateProvider>
          </AuthProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </div>
  );
};

export default App;
