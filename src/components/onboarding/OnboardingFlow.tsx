import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, Stepper, Step, StepLabel } from '@mui/material';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';
import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { setupPushNotifications } from '@/services/testPushNotifications';
import { getCurrentUserId } from '@/services/authService';
import LocationScreen from './LocationScreen';
import NotificationScreen from './NotificationScreen';
import WelcomeScreen from './WelcomeScreen';

enum OnboardingStep {
  LOCATION = 0,
  NOTIFICATIONS = 1,
  WELCOME = 2,
}

interface OnboardingState {
  currentStep: OnboardingStep;
  permissions: {
    geolocation: 'granted' | 'denied' | 'pending';
    notifications: 'granted' | 'denied' | 'pending';
  };
}

const OnboardingFlow: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTypedLanguage();
  
  const [state, setState] = useState<OnboardingState>({
    currentStep: OnboardingStep.LOCATION,
    permissions: {
      geolocation: 'pending',
      notifications: 'pending'
    }
  });

  const steps = [
    t('onboarding.stepLocation'),
    t('onboarding.stepNotifications'),
    t('onboarding.stepWelcome')
  ];

  useEffect(() => {
    // Отмечаем что onboarding был показан
    localStorage.setItem('onboarding_shown', 'true');
  }, []);

  const handleNext = () => {
    if (state.currentStep < OnboardingStep.WELCOME) {
      setState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1
      }));
    }
  };

  const handleLocationPermission = async () => {
    try {
      const permission = await Geolocation.requestPermissions();
      const status = permission.location === 'granted' ? 'granted' : 'denied';
      
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, geolocation: status }
      }));
      
      localStorage.setItem('geolocation_permission_status', status);
      handleNext();
    } catch (error) {
      console.error('Geolocation permission error:', error);
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, geolocation: 'denied' }
      }));
      localStorage.setItem('geolocation_permission_status', 'denied');
      handleNext();
    }
  };

  const handleNotificationPermission = async () => {
    try {
      // Проверяем авторизацию пользователя
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ User not authenticated during onboarding');
        setState(prev => ({
          ...prev,
          permissions: { ...prev.permissions, notifications: 'denied' }
        }));
        localStorage.setItem('notification_permission_status', 'denied');
        handleNext();
        return;
      }

      // Используем ту же логику, что и в панели администратора "Тест Уведомлений"
      const { testPushNotifications } = await import('@/services/testPushNotifications');
      
      console.log('🔐 Setting up push notifications during onboarding...');
      const result = await testPushNotifications();
      
      if (result) {
        console.log('✅ Push notifications setup successful during onboarding');
        setState(prev => ({
          ...prev,
          permissions: { ...prev.permissions, notifications: 'granted' }
        }));
        localStorage.setItem('notification_permission_status', 'granted');
      } else {
        console.error('❌ Push notifications setup failed during onboarding');
        setState(prev => ({
          ...prev,
          permissions: { ...prev.permissions, notifications: 'denied' }
        }));
        localStorage.setItem('notification_permission_status', 'denied');
      }
      
      handleNext();
    } catch (error) {
      console.error('❌ Error during push notification setup:', error);
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, notifications: 'denied' }
      }));
      localStorage.setItem('notification_permission_status', 'denied');
      handleNext();
    }
  };

  // Функция для генерации токена без отправки тестового уведомления
  const generateTokenOnly = async (): Promise<boolean> => {
    try {
      const userId = await getCurrentUserId();
      if (!userId) {
        console.error('❌ User not authenticated during onboarding');
        return false;
      }

      console.log('🔐 Generating push notification token during onboarding...');
      
      // Принудительно используем Android метод для мобильного приложения
      const { getAndroidFCMToken, registerFCMToken } = await import('@/services/testPushNotifications');
      
      // Получаем токен напрямую через Android метод
      const token = await getAndroidFCMToken();
      
      if (!token) {
        console.error('❌ Failed to get Android FCM token during onboarding');
        return false;
      }
      
      console.log('✅ Android FCM token obtained during onboarding:', token.substring(0, 20) + '...');
      
      // Регистрируем токен в базе данных
      const registered = await registerFCMToken(token);
      
      if (registered) {
        console.log('✅ Push notification token registered successfully during onboarding');
        return true;
      } else {
        console.error('❌ Failed to register push notification token during onboarding');
        return false;
      }
    } catch (error) {
      console.error('❌ Error generating push notification token:', error);
      return false;
    }
  };

  const handleComplete = async () => {
    try {
      // Генерируем токен перед завершением onboarding
      console.log('🚀 Completing onboarding and generating token...');
      await generateTokenOnly();
      
      // Завершаем onboarding
      localStorage.setItem('onboarding_completed', 'true');
      navigate('/main');
    } catch (error) {
      console.error('❌ Error during onboarding completion:', error);
      // Даже если генерация токена не удалась, завершаем onboarding
      localStorage.setItem('onboarding_completed', 'true');
      navigate('/main');
    }
  };

  const handleSkip = () => {
    localStorage.setItem('onboarding_completed', 'true');
    localStorage.setItem('onboarding_skipped', 'true');
    navigate('/main');
  };

  const pageTransition = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
    transition: { duration: 0.3 }
  };

  const renderCurrentScreen = () => {
    switch (state.currentStep) {
      case OnboardingStep.LOCATION:
        return (
          <LocationScreen
            onAllow={handleLocationPermission}
            onSkip={handleNext}
          />
        );
      case OnboardingStep.NOTIFICATIONS:
        return (
          <NotificationScreen
            onAllow={handleNotificationPermission}
            onSkip={handleNext}
          />
        );
      case OnboardingStep.WELCOME:
        return (
          <WelcomeScreen
            onGetStarted={handleComplete}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Material UI Stepper */}
      <Box sx={{ 
        width: '100%', 
        pt: 4, 
        px: 2,
        '& .MuiStepLabel-label': {
          color: '#9ca3af !important',
          fontSize: '0.875rem',
          fontFamily: 'inherit'
        },
        '& .MuiStepLabel-label.Mui-active': {
          color: '#ffffff !important',
          fontWeight: 600
        },
        '& .MuiStepLabel-label.Mui-completed': {
          color: '#10b981 !important'
        },
        '& .MuiStepIcon-root': {
          color: '#374151 !important'
        },
        '& .MuiStepIcon-root.Mui-active': {
          color: '#f97316 !important'
        },
        '& .MuiStepIcon-root.Mui-completed': {
          color: '#10b981 !important'
        }
      }}>
        <Stepper activeStep={state.currentStep} alternativeLabel>
          {steps.map((label, index) => (
            <Step key={index}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>

      {/* Skip Button */}
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={handleSkip}
          className="text-gray-400 hover:text-white transition-colors text-sm font-medium"
        >
          {t('onboarding.skip')}
        </button>
      </div>

      {/* Screen Content */}
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={state.currentStep}
            {...pageTransition}
            className="h-full"
          >
            {renderCurrentScreen()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default OnboardingFlow; 