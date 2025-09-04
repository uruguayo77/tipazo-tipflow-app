import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { storage } from '@/utils/storage';
import { PushNotificationService } from '@/services/pushNotificationService';
import { AppInstallationDetector } from '@/utils/appInstallationDetector';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  needsOnboarding: boolean;
  signOut: () => Promise<void>;
  completeOnboarding: () => void;
}

const defaultContext: AuthContextType = {
  user: null,
  loading: true,
  needsOnboarding: false,
  signOut: async () => {},
  completeOnboarding: () => {}
};

const AuthContext = createContext<AuthContextType>(defaultContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log('AuthProvider initializing...');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    console.log('AuthProvider useEffect running...');
    
    // Check for app reinstallation first
    const checkReinstallation = async () => {
      const detector = AppInstallationDetector.getInstance();
      const isReinstalled = await detector.checkAndUpdateInstallation();
      
      if (isReinstalled) {
        console.log('🔄 App reinstallation detected - clearing data and forcing onboarding');
        // Clear all user data
        detector.clearUserDataOnReinstall();
        // Mark that we need to regenerate push token
        detector.markTokenForRegeneration();
        // Force onboarding to show
        setNeedsOnboarding(true);
      }
    };
    
    checkReinstallation();
    
    // Устанавливаем таймаут для предотвращения бесконечной загрузки
    const timeoutId = setTimeout(() => {
      console.log('Auth timeout reached, setting loading to false');
      setLoading(false);
    }, 5000); // 5 секунд максимум

    // Получаем текущую сессию
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      clearTimeout(timeoutId);
      if (error) {
        console.error('Error getting session:', error);
      }
      setUser(session?.user ?? null);
      setLoading(false);
    }).catch((error) => {
      clearTimeout(timeoutId);
      console.error('Error in getSession:', error);
      setLoading(false);
    });

    // Слушаем изменения авторизации
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        setUser(session?.user ?? null);
        setLoading(false);

        // Сохраняем данные пользователя при регистрации
        if (event === 'SIGNED_IN' && session?.user) {
          try {
            const userData = session.user.user_metadata;
            if (userData.full_name) {
              await storage.setItem('userName', userData.full_name);
            }
            if (userData.nickname) {
              await storage.setItem('userNickname', userData.nickname);
            }
            if (session.user.email) {
              await storage.setItem('userEmail', session.user.email);
            }

            // Check if this is a reinstallation or first login
            const detector = AppInstallationDetector.getInstance();
            const needsTokenRegeneration = detector.needsTokenRegeneration();
            const hasCompletedOnboarding = localStorage.getItem(`${session.user.id}_onboarding_completed`) === 'true';
            
            // If app was reinstalled or no onboarding completed, force onboarding
            if (needsTokenRegeneration || !hasCompletedOnboarding) {
              console.log('🔄 Forcing onboarding due to reinstallation or first login');
              setNeedsOnboarding(true);
              // Clear any existing permission data
              detector.clearUserDataOnReinstall(session.user.id);
              // Don't auto-initialize push notifications - wait for onboarding
              return;
            }

            // 🔔 Only auto-initialize push notifications if onboarding was completed
            try {
              console.log('🔔 Auto-initializing push notifications for user:', session.user.email);
              const pushService = PushNotificationService.getInstance();
              const success = await pushService.initializeOnUserLogin();
              
              if (success) {
                console.log('✅ Push notifications auto-initialized successfully');
              } else {
                console.log('⚠️ Push notifications not initialized (permissions not granted)');
              }
            } catch (pushError) {
              console.warn('⚠️ Push notifications auto-initialization failed:', pushError);
              // Не показываем ошибку пользователю, это не критично
            }
          } catch (error) {
            console.error('Error saving user data:', error);
          }
        }
        
        // Clear onboarding state on sign out
        if (event === 'SIGNED_OUT') {
          setNeedsOnboarding(false);
        }
      }
    );

    return () => {
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, []);

  const completeOnboarding = () => {
    setNeedsOnboarding(false);
    localStorage.setItem('onboarding_completed', 'true');
  };

  const signOut = async () => {
    const currentUser = user;
    const { error } = await supabase.auth.signOut();
    if (!error) {
      // Очищаем хранилище при выходе
      await storage.removeItem('userName');
      await storage.removeItem('userNickname');
      await storage.removeItem('userEmail');
      await storage.removeItem('userAvatar');
      
      // Clear user-specific onboarding data if user was available
      if (currentUser) {
        const userId = currentUser.id;
        localStorage.removeItem(`${userId}_onboarding_completed`);
        localStorage.removeItem(`${userId}_onboarding_skipped`);
        localStorage.removeItem(`${userId}_onboarding_shown`);
        localStorage.removeItem(`${userId}_geolocation_permission_status`);
        localStorage.removeItem(`${userId}_notification_permission_status`);
      }
      
      // Clear legacy keys for backward compatibility
      localStorage.removeItem('onboarding_completed');
      localStorage.removeItem('geolocation_granted');
      localStorage.removeItem('notifications_granted');
      localStorage.removeItem('user_location');
      localStorage.removeItem('app_features_initialized');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, needsOnboarding, signOut, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
};

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { useAuth };
