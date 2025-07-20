import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Typography,
  Button,
  Stepper,
  Step,
  StepLabel,
  Container,
  ThemeProvider,
  createTheme,
  StepIconProps,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import { Check, LocationOn, Notifications, RocketLaunch, MyLocation, Warning, Security, Info } from '@mui/icons-material';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';
import { useOnboarding } from '@/hooks/useOnboarding';
import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { PinContainer } from '@/components/ui/pin-container';
import { AuroraText } from "@/components/magicui/aurora-text";
import { WarpBackground } from "@/components/magicui/warp-background";
import { ShimmerButton } from "@/components/magicui/shimmer-button";

// Mapbox токен
const MAPBOX_TOKEN = 'pk.eyJ1IjoiaWNyeXB0b2ZyZWFrIiwiYSI6ImNtYnhieGE4cjFhcW8ya3B1NXRreThxZXIifQ.s32qHjkFoiS-Qauyqa6REg';

// Темная тема для MUI с темными кнопками
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#4A5568', // Темно-серый
    },
    background: {
      default: 'transparent',
      paper: 'transparent',
    },
    text: {
      primary: '#FFFFFF',
      secondary: '#C7C7C7',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
      fontSize: '1.5rem',
      lineHeight: 1.3,
    },
    body1: {
      fontSize: '1rem',
      lineHeight: 1.5,
    },
  },
  components: {
    MuiStepper: {
      styleOverrides: {
        root: {
          '& .MuiStepLabel-root .Mui-active': {
            color: '#4A5568',
          },
          '& .MuiStepLabel-root .Mui-completed': {
            color: '#48BB78',
          },
        },
      },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: {
          '&.Mui-active': {
            color: '#4A5568',
          },
          '&.Mui-completed': {
            color: '#48BB78',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '1rem',
          padding: '12px 32px',
          background: 'linear-gradient(135deg, #2D3748 0%, #4A5568 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #1A202C 0%, #2D3748 100%)',
          },
          '&:disabled': {
            background: 'linear-gradient(135deg, #2D3748 0%, #4A5568 100%)',
            opacity: 0.6,
          },
        },
      },
    },
  },
});

enum OnboardingStep {
  LOCATION = 0,
  NOTIFICATIONS = 1,
  WELCOME = 2,
}

interface OnboardingState {
  activeStep: OnboardingStep;
  completedSteps: Set<number>;
  permissions: {
    geolocation: 'granted' | 'denied' | 'pending';
    notifications: 'granted' | 'denied' | 'pending';
  };
  userLocation: { lat: number; lng: number } | null;
  isSearchingLocation: boolean;
}

// Кастомные иконки для stepper
const CustomStepIcon: React.FC<StepIconProps> = ({ active, completed, icon }) => {
  const stepIcons: { [index: string]: React.ReactElement } = {
    1: <LocationOn />,
    2: <Notifications />,
    3: <RocketLaunch />,
  };

  if (completed) {
    return (
      <Box
        sx={{
          backgroundColor: '#48BB78',
          borderRadius: '50%',
          width: 24,
          height: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Check sx={{ fontSize: 16, color: 'white' }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        backgroundColor: active ? '#4A5568' : '#2D3748',
        borderRadius: '50%',
        width: 24,
        height: 24,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
      }}
    >
      {React.cloneElement(stepIcons[String(icon)], { sx: { fontSize: 16 } })}
    </Box>
  );
};

// Компонент мокапа уведомления
interface NotificationMockupProps {
  icon: React.ReactNode;
  title: string;
  message: string;
  severity: 'danger' | 'warning' | 'info' | 'success';
  delay?: number;
  position: { top?: string; left?: string; right?: string; bottom?: string };
  hasButton?: boolean;
  buttonText?: string;
  onButtonClick?: () => void;
}

const NotificationMockup: React.FC<NotificationMockupProps> = ({ 
  icon, 
  title, 
  message, 
  severity, 
  delay = 0, 
  position,
  hasButton = false,
  buttonText = 'Action',
  onButtonClick 
}) => {
  const getSeverityColors = () => {
    switch (severity) {
      case 'danger':
        return {
          background: 'linear-gradient(135deg, #E53E3E 0%, #C53030 100%)',
          border: '#F56565',
          glow: 'rgba(229, 62, 62, 0.4)'
        };
      case 'warning':
        return {
          background: 'linear-gradient(135deg, #DD6B20 0%, #C05621 100%)',
          border: '#F6AD55',
          glow: 'rgba(221, 107, 32, 0.4)'
        };
      case 'info':
        return {
          background: 'linear-gradient(135deg, #3182CE 0%, #2C5282 100%)',
          border: '#63B3ED',
          glow: 'rgba(49, 130, 206, 0.4)'
        };
      case 'success':
        return {
          background: 'linear-gradient(135deg, #48BB78 0%, #38A169 100%)',
          border: '#68D391',
          glow: 'rgba(72, 187, 120, 0.4)'
        };
      default:
        return {
          background: 'linear-gradient(135deg, #4A5568 0%, #2D3748 100%)',
          border: '#A0AEC0',
          glow: 'rgba(74, 85, 104, 0.4)'
        };
    }
  };

  const colors = getSeverityColors();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ 
        delay: delay,
        duration: 0.6
      }}
      style={{
        position: 'absolute',
        ...position,
        zIndex: 10
      }}
    >
      <Box
        sx={{
          width: 280,
          background: colors.background,
          borderRadius: 2,
          p: 2,
          boxShadow: `0 8px 32px ${colors.glow}`,
          border: `1px solid ${colors.border}`,
          backdropFilter: 'blur(10px)',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'translateY(-8px) scale(1.05)',
            boxShadow: `0 16px 48px ${colors.glow}`,
            border: `2px solid ${colors.border}`,
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              mt: 0.5
            }}
          >
            {React.cloneElement(icon as React.ReactElement, {
              sx: { fontSize: 18, color: 'white' }
            })}
          </Box>
          
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              sx={{
                color: 'white',
                fontWeight: 700,
                fontSize: '0.9rem',
                mb: 0.5,
                lineHeight: 1.2
              }}
            >
              {title}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255, 255, 255, 0.9)',
                fontSize: '0.8rem',
                lineHeight: 1.3,
                mb: hasButton ? 1.5 : 0
              }}
            >
              {message}
            </Typography>
            
            {/* Кнопка если hasButton = true */}
            {hasButton && (
              <Button
                variant="contained"
                onClick={onButtonClick}
                sx={{
                  mt: 1,
                  py: 0.75,
                  px: 2,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  borderRadius: 2,
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  textTransform: 'none',
                  minWidth: 'auto',
                  '&:hover': {
                    background: 'rgba(255, 255, 255, 0.3)',
                    transform: 'translateY(-1px)',
                  },
                  transition: 'all 0.2s ease'
                }}
              >
                {buttonText}
              </Button>
            )}
          </Box>
        </Box>
        
        {/* Индикатор времени */}
        <Box
          sx={{
            mt: 1.5,
            height: 2,
            background: 'rgba(255, 255, 255, 0.2)',
            borderRadius: 1,
            overflow: 'hidden'
          }}
        >
          <motion.div
            initial={{ width: '100%' }}
            animate={{ width: '0%' }}
            transition={{ duration: 5, delay: delay + 0.6, ease: "linear" }}
            style={{
              height: '100%',
              background: 'rgba(255, 255, 255, 0.8)',
              borderRadius: 4
            }}
          />
        </Box>
      </Box>
    </motion.div>
  );
};

const OnboardingMinimal: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTypedLanguage();
  const { getUserKey, markCompleted } = useOnboarding();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  
  const [state, setState] = useState<OnboardingState>({
    activeStep: OnboardingStep.LOCATION,
    completedSteps: new Set(),
    permissions: {
      geolocation: 'pending',
      notifications: 'pending'
    },
    userLocation: null,
    isSearchingLocation: false
  });

  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const steps = [
    {
      id: OnboardingStep.LOCATION,
      title: t('onboarding.locationTitle') || 'Enable Location Access',
      description: t('onboarding.locationDescription') || 'To receive alerts about incidents near you and ensure accurate safety updates in real time.',
      buttonText: t('onboarding.locationButton') || 'Allow Location'
    },
    {
      id: OnboardingStep.NOTIFICATIONS,
      title: t('onboarding.notificationsTitle') || 'Enable Notifications',
      description: t('onboarding.notificationsDescription') || 'Stay informed instantly about important incidents, community updates, and emergency alerts.',
      buttonText: t('onboarding.notificationsButton') || 'Enable Notifications'
    },
    {
      id: OnboardingStep.WELCOME,
      title: t('onboarding.welcomeTitle') || 'Welcome to RADAR',
      description: t('onboarding.welcomeDescription') || 'Your safety is in your hands. You\'re ready to receive real-time alerts and join your community.',
      buttonText: t('onboarding.welcomeButton') || 'Get Started'
    }
  ];

  useEffect(() => {
    localStorage.setItem(getUserKey('onboarding_shown'), 'true');
  }, [getUserKey]);

  // Инициализация карты при первом шаге
  useEffect(() => {
    if (state.activeStep === OnboardingStep.LOCATION && mapRef.current && !mapInstanceRef.current) {
      initializeMap();
    }
  }, [state.activeStep]);

  const initializeMap = () => {
    if (!mapRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      const map = new mapboxgl.Map({
        container: mapRef.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: [-66.9036, 10.4806], // Caracas coordinates
        zoom: 12,
        pitch: 0,
        bearing: 0,
        attributionControl: false, // Убираем копирайт
        logoPosition: 'bottom-right' // Перемещаем логотип, но его все равно скроем через CSS
      });

      // НЕ добавляем никаких контролов - чистая карта
      // map.addControl(new mapboxgl.NavigationControl(), 'top-right'); // УБРАНО

      map.on('load', () => {
        mapInstanceRef.current = map;
      });

    } catch (error) {
      console.error('Error initializing Mapbox:', error);
    }
  };

  const addLocationMarker = (lat: number, lng: number) => {
    if (!mapInstanceRef.current) return;

    // Удаляем предыдущий маркер
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Создаем элемент маркера с пульсирующим эффектом
    const markerElement = document.createElement('div');
    markerElement.innerHTML = `
      <div style="
        position: relative;
        width: 24px;
        height: 24px;
      ">
        <!-- Пульсирующий круг -->
        <div style="
          position: absolute;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(72, 187, 120, 0.3);
          top: -8px;
          left: -8px;
          animation: userLocationPulse 2s infinite;
        "></div>
        
        <!-- Основной маркер -->
        <div style="
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4285F4 0%, #34A853 100%);
          border: 3px solid white;
          box-shadow: 0 2px 15px rgba(66, 133, 244, 0.6);
          position: relative;
          z-index: 2;
        ">
          <!-- Точка в центре -->
          <div style="
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: white;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
          "></div>
        </div>
      </div>
    `;

    // Создаем и добавляем маркер
    const marker = new mapboxgl.Marker(markerElement)
      .setLngLat([lng, lat])
      .addTo(mapInstanceRef.current);

    markerRef.current = marker;

    // Центрируем карту на маркере с более высоким zoom для лучшей детализации
    mapInstanceRef.current.flyTo({
      center: [lng, lat],
      zoom: 16,
      duration: 1500
    });
  };

  const handleNext = () => {
    if (state.activeStep < OnboardingStep.WELCOME) {
      setState(prev => ({
        ...prev,
        activeStep: prev.activeStep + 1,
        completedSteps: new Set([...prev.completedSteps, prev.activeStep])
      }));
    }
  };

  const handleLocationPermission = async () => {
    setState(prev => ({ ...prev, isSearchingLocation: true }));

    try {
      const isWeb = Capacitor.getPlatform() === 'web';
      
      if (isWeb) {
        // Для веб-версии используем стандартный Web API
        if (!navigator.geolocation) {
          throw new Error('Geolocation is not supported by this browser.');
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            
            setState(prev => ({
              ...prev,
              permissions: { ...prev.permissions, geolocation: 'granted' },
              userLocation: { lat: latitude, lng: longitude },
              isSearchingLocation: false
            }));
            
            // Сначала показываем позицию на карте
            addLocationMarker(latitude, longitude);
            
            localStorage.setItem(getUserKey('geolocation_permission_status'), 'granted');
            
                      // Даем пользователю время увидеть свою позицию на карте (2 секунды)
          setTimeout(() => {
            // Показываем уведомление об успехе
            setSuccessMessage(t('onboarding.locationSuccess') || '✓ Location detected and geolocation is active!');
            setShowSuccess(true);
              
              // Ждем 5 секунд для подтверждения, затем переходим на следующий шаг
              setTimeout(() => {
                handleNext();
              }, 5000);
            }, 2000);
          },
          (error) => {
            console.error('Web geolocation error:', error);
            setState(prev => ({
              ...prev,
              permissions: { ...prev.permissions, geolocation: 'denied' },
              isSearchingLocation: false
            }));
            localStorage.setItem(getUserKey('geolocation_permission_status'), 'denied');
            handleNext();
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          }
        );
      } else {
        // Для мобильных устройств используем Capacitor API
        const permission = await Geolocation.requestPermissions();
        
        if (permission.location === 'granted') {
          // Получаем текущую позицию
          const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
          });
          
          const { latitude, longitude } = position.coords;
          
          setState(prev => ({
            ...prev,
            permissions: { ...prev.permissions, geolocation: 'granted' },
            userLocation: { lat: latitude, lng: longitude },
            isSearchingLocation: false
          }));
          
          // Сначала показываем позицию на карте
          addLocationMarker(latitude, longitude);
          
          localStorage.setItem(getUserKey('geolocation_permission_status'), 'granted');
          
          // Даем пользователю время увидеть свою позицию на карте (2 секунды)
          setTimeout(() => {
            // Показываем уведомление об успехе
            setSuccessMessage(t('onboarding.locationSuccess') || '✓ Location detected and geolocation is active!');
            setShowSuccess(true);
            
            // Ждем 5 секунд для подтверждения, затем переходим на следующий шаг
            setTimeout(() => {
              handleNext();
            }, 5000);
          }, 2000);
        } else {
          setState(prev => ({
            ...prev,
            permissions: { ...prev.permissions, geolocation: 'denied' },
            isSearchingLocation: false
          }));
          localStorage.setItem(getUserKey('geolocation_permission_status'), 'denied');
          handleNext();
        }
      }
    } catch (error) {
      console.error('Geolocation permission error:', error);
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, geolocation: 'denied' },
        isSearchingLocation: false
      }));
      localStorage.setItem(getUserKey('geolocation_permission_status'), 'denied');
      handleNext();
    }
  };

  const handleNotificationPermission = async () => {
    try {
      // Используем новый метод который сначала запрашивает разрешения, а потом инициализирует
      const { PushNotificationService } = await import('@/services/pushNotificationService');
      const success = await PushNotificationService.getInstance().requestPermissionsAndInitialize();
      
      const status = success ? 'granted' : 'denied';
      
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, notifications: status }
      }));
      
      if (status === 'granted') {
        console.log('✅ Push notifications enabled by user');
        setSuccessMessage(t('onboarding.notificationsSuccess') || '✓ Notifications enabled! You\'ll receive real-time safety alerts.');
        setShowSuccess(true);
      }
      
      localStorage.setItem(getUserKey('notification_permission_status'), status);
      
      setTimeout(() => {
        handleNext();
      }, status === 'granted' ? 2000 : 500);
    } catch (error) {
      console.error('Notification permission error:', error);
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, notifications: 'denied' }
      }));
      localStorage.setItem(getUserKey('notification_permission_status'), 'denied');
      handleNext();
    }
  };

  const handleComplete = () => {
    // Используем функцию из useOnboarding для правильного завершения
    markCompleted();
    // Перенаправляем на главный экран вместо авторизации
    navigate('/main');
  };

  const handleStepAction = () => {
    switch (state.activeStep) {
      case OnboardingStep.LOCATION:
        handleLocationPermission();
        break;
      case OnboardingStep.NOTIFICATIONS:
        handleNotificationPermission();
        break;
      case OnboardingStep.WELCOME:
        handleComplete();
        break;
    }
  };

  const currentStep = steps[state.activeStep];

  const pageTransition = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(180deg, #0E0E0E 0%, #1C1C1C 100%)',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Container 
          maxWidth="sm" 
          sx={{ 
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            py: 3,
          }}
        >
          {/* Stepper в верхней части */}
          <Box sx={{ mb: 4 }}>
            <Stepper 
              activeStep={state.activeStep} 
              alternativeLabel
              sx={{
                '& .MuiStepConnector-line': {
                  borderColor: '#333',
                },
                '& .MuiStepLabel-label': {
                  color: '#666',
                  fontSize: '0.75rem',
                  '&.Mui-active': {
                    color: '#4A5568',
                  },
                  '&.Mui-completed': {
                    color: '#48BB78',
                  },
                },
              }}
            >
              {steps.map((step, index) => (
                <Step key={step.id} completed={state.completedSteps.has(step.id)}>
                  <StepLabel StepIconComponent={CustomStepIcon}>
                    {index === 0 ? 'Location' : index === 1 ? 'Notifications' : 'Welcome'}
                  </StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          {/* Основной контент */}
          <Box 
            sx={{ 
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              textAlign: 'center',
              px: 2,
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={state.activeStep}
                {...pageTransition}
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center',
                  height: '100%',
                  justifyContent: 'center',
                }}
              >
                {/* Заголовок */}
                <Typography
                  variant="h4"
                  sx={{
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: { xs: '1.4rem', sm: '1.5rem' },
                    mb: 3,
                    lineHeight: 1.3,
                  }}
                >
                  {currentStep.title}
                </Typography>

                {/* Описание */}
                <Typography
                  variant="body1"
                  sx={{
                    color: '#C7C7C7',
                    fontSize: '1rem',
                    lineHeight: 1.5,
                    maxWidth: '90%',
                    mb: state.activeStep === OnboardingStep.LOCATION ? 2 : 6,
                    px: 1,
                  }}
                >
                  {currentStep.description}
                </Typography>

                {/* Инструкция для шага геолокации */}
                {state.activeStep === OnboardingStep.LOCATION && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#48BB78',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      mb: 4,
                      opacity: 0.8,
                    }}
                  >
                    💡 Click on the interactive map below to start location detection
                  </Typography>
                )}

                {/* Контент для каждого шага */}
                {state.activeStep === OnboardingStep.LOCATION && (
                  <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4, position: 'relative' }}>
                    <PinContainer
                      title={state.isSearchingLocation ? "Detecting your position..." : state.userLocation ? "✓ Location detected successfully!" : "Click to detect your location"}
                      onClick={handleLocationPermission}
                      className="w-80 h-60"
                    >
                      {/* Mapbox карта внутри PinContainer */}
                      <Box
                        ref={mapRef}
                        sx={{
                          width: '100%',
                          height: '100%',
                          borderRadius: 4,
                          overflow: 'hidden',
                          position: 'relative',
                          // Скрываем все элементы Mapbox через CSS
                          '& .mapboxgl-ctrl-top-right': {
                            display: 'none !important',
                          },
                          '& .mapboxgl-ctrl-bottom-right': {
                            display: 'none !important',
                          },
                          '& .mapboxgl-ctrl-bottom-left': {
                            display: 'none !important',
                          },
                          '& .mapboxgl-ctrl-attrib': {
                            display: 'none !important',
                          },
                          '& .mapboxgl-ctrl-logo': {
                            display: 'none !important',
                          },
                          '& .mapboxgl-ctrl': {
                            display: 'none !important',
                          }
                        }}
                      />
                      
                      {/* Оверлей для поиска геолокации */}
                      {state.isSearchingLocation && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 1,
                            zIndex: 1000,
                          }}
                        >
                          <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
                          >
                            <Box sx={{ position: 'relative', mb: 2 }}>
                              <CircularProgress 
                                size={40} 
                                sx={{ 
                                  color: '#48BB78',
                                  '& .MuiCircularProgress-circle': {
                                    strokeLinecap: 'round',
                                  }
                                }} 
                              />
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: '50%',
                                  left: '50%',
                                  transform: 'translate(-50%, -50%)',
                                }}
                              >
                                <MyLocation sx={{ color: '#48BB78', fontSize: 20 }} />
                              </Box>
                            </Box>
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                color: '#48BB78', 
                                fontWeight: 600,
                                textAlign: 'center',
                                fontSize: '0.8rem',
                                animation: 'pulse 2s infinite' 
                              }}
                            >
                              Searching...
                            </Typography>
                          </motion.div>
                        </Box>
                      )}
                    </PinContainer>
                  </Box>
                )}

                {state.activeStep === OnboardingStep.NOTIFICATIONS && (
                  <Box sx={{ position: 'relative', width: '100%', height: 350 }}>
                    {/* Мокап уведомления об опасной зоне */}
                    <NotificationMockup
                      icon={<Warning />}
                      title="Danger Zone Alert"
                      message="You are approaching a high-risk area. Stay alert and avoid if possible."
                      severity="danger"
                      delay={0.5}
                      position={{ top: '10px', left: '10px' }}
                    />
                    
                    {/* Мокап уведомления об инциденте поблизости */}
                    <NotificationMockup
                      icon={<Security />}
                      title="Incident Nearby"
                      message="Traffic accident reported 200m ahead. Consider alternative route."
                      severity="warning"
                      delay={1.2}
                      position={{ top: '80px', right: '15px' }}
                    />
                    
                    {/* Мокап общественного оповещения */}
                    <NotificationMockup
                      icon={<Info />}
                      title="Community Alert"
                      message="Emergency services conducting operation in your area. Expect delays."
                      severity="info"
                      delay={1.9}
                      position={{ bottom: '100px', left: '20px' }}
                    />
                    
                    {/* Мокап уведомления с подтверждением (зелёный) */}
                    <NotificationMockup
                      icon={<Check />}
                      title="Enable Safety Alerts"
                      message="Get instant notifications about incidents near you for better safety."
                      severity="success"
                      delay={2.6}
                      position={{ bottom: '10px', right: '15px' }}
                      hasButton={true}
                      buttonText="Enable Notifications"
                      onButtonClick={handleNotificationPermission}
                    />
                  </Box>
                )}

                {state.activeStep === OnboardingStep.WELCOME && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{ width: '100%', height: '100%', position: 'relative' }}
                  >
                    <WarpBackground className="fixed inset-0 flex items-center justify-center">
                      <div />
                    </WarpBackground>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </Box>

          {/* Кнопка внизу - скрыта для шагов LOCATION и NOTIFICATIONS */}
          {state.activeStep !== OnboardingStep.LOCATION && state.activeStep !== OnboardingStep.NOTIFICATIONS && (
            <Box sx={{ pt: 3, textAlign: 'center' }}>
              <Button
                variant="contained"
                onClick={handleStepAction}
                disabled={state.isSearchingLocation}
                sx={{
                  minWidth: 200,
                  py: 1.5,
                  fontSize: '1rem',
                  fontWeight: 600,
                  borderRadius: 3,
                  background: 'linear-gradient(135deg, #2D3748 0%, #4A5568 100%)',
                  boxShadow: '0 4px 20px rgba(45, 55, 72, 0.3)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1A202C 0%, #2D3748 100%)',
                    boxShadow: '0 6px 25px rgba(45, 55, 72, 0.4)',
                    transform: 'translateY(-1px)',
                  },
                  transition: 'all 0.2s ease',
                }}
              >
                {state.isSearchingLocation ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={16} sx={{ color: 'white' }} />
                    <span>Searching...</span>
                  </Box>
                ) : (
                  currentStep.buttonText
                )}
              </Button>
            </Box>
          )}
        </Container>

        {/* Success notification */}
        <Snackbar
          open={showSuccess}
          autoHideDuration={4000}
          onClose={() => setShowSuccess(false)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert 
            onClose={() => setShowSuccess(false)} 
            severity="success" 
            sx={{ 
              backgroundColor: '#48BB78',
              color: 'white',
              '& .MuiAlert-icon': {
                color: 'white'
              }
            }}
          >
            {successMessage}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
};

export default OnboardingMinimal; 