import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useOnboarding } from '@/hooks/useOnboarding';
import { TransitionSpinner } from '@/components/ui/transition-spinner';

interface OnboardingWrapperProps {
  children: React.ReactNode;
}

const OnboardingWrapper: React.FC<OnboardingWrapperProps> = ({ children }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { needsOnboarding, isCompleted, isSkipped } = useOnboarding();

  useEffect(() => {
    console.log('OnboardingWrapper: Effect triggered', {
      user: !!user,
      needsOnboarding,
      isCompleted,
      isSkipped
    });
    
    if (user && needsOnboarding) {
      console.log('OnboardingWrapper: Navigating to onboarding');
      navigate('/onboarding', { replace: true });
    }
  }, [user, needsOnboarding, navigate, isCompleted, isSkipped]);

  // Показываем спиннер пока проверяем статус onboarding
  if (user && needsOnboarding) {
    return <TransitionSpinner />;
  }

  return <>{children}</>;
};

export default OnboardingWrapper; 