import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface OnboardingStatus {
  isCompleted: boolean;
  isSkipped: boolean;
  needsOnboarding: boolean;
}

export const useOnboarding = () => {
  const { user } = useAuth();
  const [status, setStatus] = useState<OnboardingStatus>({
    isCompleted: false,
    isSkipped: false,
    needsOnboarding: false
  });

  useEffect(() => {
    if (user) {
      checkOnboardingStatus();
    }
  }, [user]);

  // Генерируем пользовательские ключи для localStorage
  const getUserKey = (key: string) => {
    return user ? `${user.id}_${key}` : key;
  };

  const checkOnboardingStatus = () => {
    if (!user) {
      setStatus({
        isCompleted: false,
        isSkipped: false,
        needsOnboarding: false
      });
      return;
    }

    const completed = localStorage.getItem(getUserKey('onboarding_completed')) === 'true';
    const skipped = localStorage.getItem(getUserKey('onboarding_skipped')) === 'true';
    const shown = localStorage.getItem(getUserKey('onboarding_shown')) === 'true';
    
    // Определяем нужен ли onboarding
    const needsOnboarding = !completed && !skipped && !shown;
    
    setStatus({
      isCompleted: completed,
      isSkipped: skipped,
      needsOnboarding
    });
  };

  const markCompleted = () => {
    if (!user) return;
    
    localStorage.setItem(getUserKey('onboarding_completed'), 'true');
    localStorage.setItem(getUserKey('onboarding_shown'), 'true');
    setStatus(prev => ({
      ...prev,
      isCompleted: true,
      needsOnboarding: false
    }));
  };

  const markSkipped = () => {
    if (!user) return;
    
    localStorage.setItem(getUserKey('onboarding_skipped'), 'true');
    localStorage.setItem(getUserKey('onboarding_shown'), 'true');
    setStatus(prev => ({
      ...prev,
      isSkipped: true,
      needsOnboarding: false
    }));
  };

  const reset = () => {
    if (!user) return;
    
    localStorage.removeItem(getUserKey('onboarding_completed'));
    localStorage.removeItem(getUserKey('onboarding_skipped'));
    localStorage.removeItem(getUserKey('onboarding_shown'));
    localStorage.removeItem(getUserKey('geolocation_permission_status'));
    localStorage.removeItem(getUserKey('notification_permission_status'));
    
    setStatus({
      isCompleted: false,
      isSkipped: false,
      needsOnboarding: true
    });
  };

  const shouldShowOnboarding = (isFirstLogin: boolean = false) => {
    return isFirstLogin || status.needsOnboarding;
  };

  const forceOnboarding = () => {
    if (!user) return;
    
    localStorage.removeItem(getUserKey('onboarding_completed'));
    localStorage.removeItem(getUserKey('onboarding_skipped'));
    localStorage.removeItem(getUserKey('onboarding_shown'));
    
    setStatus({
      isCompleted: false,
      isSkipped: false,
      needsOnboarding: true
    });
  };

  return {
    ...status,
    markCompleted,
    markSkipped,
    reset,
    forceOnboarding,
    shouldShowOnboarding,
    checkOnboardingStatus,
    getUserKey // Экспортируем для использования в других компонентах
  };
};