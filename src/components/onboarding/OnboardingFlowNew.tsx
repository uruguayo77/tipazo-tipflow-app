import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';
import { Geolocation } from '@capacitor/geolocation';
import { PushNotifications } from '@capacitor/push-notifications';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { MapPin, Bell, CheckCircle2, Compass, Rocket } from 'lucide-react';

enum OnboardingStep {
  LOCATION = 0,
  NOTIFICATIONS = 1,
  WELCOME = 2,
}

interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: Set<number>;
  permissions: {
    geolocation: 'granted' | 'denied' | 'pending';
    notifications: 'granted' | 'denied' | 'pending';
  };
}

const OnboardingFlowNew: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTypedLanguage();
  
  const [state, setState] = useState<OnboardingState>({
    currentStep: OnboardingStep.LOCATION,
    completedSteps: new Set(),
    permissions: {
      geolocation: 'pending',
      notifications: 'pending'
    }
  });

  const steps = [
    {
      id: OnboardingStep.LOCATION,
      icon: Compass,
      title: t('onboarding.stepLocation'),
      description: t('onboarding.locationDescription')
    },
    {
      id: OnboardingStep.NOTIFICATIONS,
      icon: Bell,
      title: t('onboarding.stepNotifications'),
      description: t('onboarding.notificationsDescription')
    },
    {
      id: OnboardingStep.WELCOME,
      icon: Rocket,
      title: t('onboarding.stepWelcome'),
      description: t('onboarding.welcomeDescription')
    }
  ];

  useEffect(() => {
    localStorage.setItem('onboarding_shown', 'true');
  }, []);

  const handleNext = () => {
    if (state.currentStep < OnboardingStep.WELCOME) {
      setState(prev => ({
        ...prev,
        currentStep: prev.currentStep + 1,
        completedSteps: new Set([...prev.completedSteps, prev.currentStep])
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
      const permission = await PushNotifications.requestPermissions();
      const status = permission.receive === 'granted' ? 'granted' : 'denied';
      
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, notifications: status }
      }));
      
      localStorage.setItem('notification_permission_status', status);
      handleNext();
    } catch (error) {
      console.error('Notification permission error:', error);
      setState(prev => ({
        ...prev,
        permissions: { ...prev.permissions, notifications: 'denied' }
      }));
      localStorage.setItem('notification_permission_status', 'denied');
      handleNext();
    }
  };

  const handleComplete = () => {
    localStorage.setItem('onboarding_completed', 'true');
    navigate('/main');
  };

  const handleSkip = () => {
    localStorage.setItem('onboarding_completed', 'true');
    localStorage.setItem('onboarding_skipped', 'true');
    navigate('/main');
  };

  const progressValue = ((state.completedSteps.size) / steps.length) * 100;
  const currentStepInfo = steps[state.currentStep];

  const renderStepContent = () => {
    switch (state.currentStep) {
      case OnboardingStep.LOCATION:
        return (
          <LocationStepContent 
            onAllow={handleLocationPermission}
            onSkip={handleNext}
          />
        );
      case OnboardingStep.NOTIFICATIONS:
        return (
          <NotificationStepContent 
            onAllow={handleNotificationPermission}
            onSkip={handleNext}
          />
        );
      case OnboardingStep.WELCOME:
        return (
          <WelcomeStepContent 
            onGetStarted={handleComplete}
          />
        );
      default:
        return null;
    }
  };

  const pageTransition = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
    transition: { duration: 0.3 }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="flex h-screen max-w-6xl mx-auto items-start mobile:flex-col mobile:flex-nowrap mobile:gap-0">
        
        {/* Left Sidebar - Progress Panel */}
        <div className="flex w-80 flex-none flex-col items-start self-stretch border-r border-solid border-gray-800 mobile:h-auto mobile:w-full mobile:flex-none mobile:border-b mobile:border-solid mobile:border-gray-800">
          
          {/* Header */}
          <div className="flex w-full flex-col items-start gap-4 border-b border-solid border-gray-800 px-6 py-6">
            <div className="flex w-full flex-col items-start gap-1">
              <span className="w-full text-2xl font-bold text-white">
                Welcome to RADAR
              </span>
              <span className="text-sm text-gray-400">
                Set up your safety alerts
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="flex w-full items-center gap-4">
              <Progress 
                value={progressValue} 
                className="flex-1 bg-gray-800"
                indicatorClassName="bg-gradient-to-r from-orange-500 to-red-500"
              />
              <span className="text-xs font-semibold text-white">
                {state.completedSteps.size}/{steps.length} completed
              </span>
            </div>
          </div>

          {/* Steps List */}
          <div className="flex w-full flex-col items-start px-2 py-2">
            {steps.map((step, index) => {
              const isCompleted = state.completedSteps.has(step.id);
              const isCurrent = state.currentStep === step.id;
              const StepIcon = step.icon;
              
              return (
                <div 
                  key={step.id}
                  className={`flex w-full items-center gap-4 overflow-hidden rounded-md px-4 py-3 ${
                    isCurrent ? 'bg-gradient-to-r from-orange-500/20 to-red-500/20' : ''
                  }`}
                >
                  {/* Icon */}
                  <div className="relative">
                    <StepIcon 
                      className={`w-5 h-5 ${
                        isCompleted ? 'hidden' : 
                        isCurrent ? 'text-orange-500' : 'text-gray-500'
                      }`} 
                    />
                    <CheckCircle2 
                      className={`w-5 h-5 text-green-500 ${
                        isCompleted ? 'block' : 'hidden'
                      }`} 
                    />
                  </div>
                  
                  {/* Step Title */}
                  <span className={`grow shrink-0 basis-0 text-sm font-semibold ${
                    isCompleted ? 'text-green-400' : 
                    isCurrent ? 'text-orange-400' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Content Area */}
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-6 self-stretch px-6 py-6 mobile:h-auto mobile:w-full mobile:flex-none">
          
          {/* Step Content */}
          <div className="flex w-full grow shrink-0 basis-0 flex-col items-start gap-4">
            <div className="flex w-full flex-col items-start gap-1">
              <h1 className="text-2xl font-bold text-white">
                {currentStepInfo.title}
              </h1>
              <p className="text-gray-400">
                {currentStepInfo.description}
              </p>
            </div>

            {/* Dynamic Step Content */}
            <div className="flex-1 w-full">
              <AnimatePresence mode="wait">
                <motion.div
                  key={state.currentStep}
                  {...pageTransition}
                  className="h-full w-full"
                >
                  {renderStepContent()}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Navigation */}
          <div className="flex w-full items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={handleSkip}
              className="text-gray-400 hover:text-white hover:bg-gray-800"
            >
              {t('onboarding.skip')}
            </Button>
            
            {state.currentStep === OnboardingStep.WELCOME ? (
              <Button
                onClick={handleComplete}
                className="bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600"
              >
                {t('onboarding.welcomeButton')}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

// Step Content Components
const LocationStepContent: React.FC<{
  onAllow: () => void;
  onSkip: () => void;
}> = ({ onAllow, onSkip }) => {
  const { t } = useTypedLanguage();

  return (
    <div className="flex flex-col items-center justify-center h-full space-y-8">
      {/* Icon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-32 h-32 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-2xl"
      >
        <span className="text-6xl">🧭</span>
      </motion.div>

      {/* Mock Map Visual */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="w-full max-w-md h-48 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg border border-gray-700 flex items-center justify-center relative overflow-hidden"
      >
        <div className="absolute inset-2 bg-gradient-to-br from-blue-900/30 to-green-900/30 rounded"></div>
        <motion.div
          animate={{ y: [-2, 2, -2] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-3xl z-10"
        >
          📍
        </motion.div>
        <div className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
      </motion.div>

      {/* Action Button */}
      <Button
        onClick={onAllow}
        className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold py-3 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
      >
        {t('onboarding.locationButton')}
      </Button>
    </div>
  );
};

const NotificationStepContent: React.FC<{
  onAllow: () => void;
  onSkip: () => void;
}> = ({ onAllow, onSkip }) => {
  const { t } = useTypedLanguage();

  return (
    <div className="flex flex-col items-center justify-center h-full space-y-8">
      {/* Icon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center shadow-2xl"
      >
        <motion.span
          animate={{ rotate: [-5, 5, -5] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="text-6xl"
        >
          🔔
        </motion.span>
      </motion.div>

      {/* Mock Notification */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-4 border border-gray-700">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
            className="bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-lg p-3"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-lg">🛡️</span>
              </div>
              <div className="flex-1">
                <div className="text-white text-sm font-medium">RADAR Alert</div>
                <div className="text-gray-300 text-xs">Incident reported nearby</div>
              </div>
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Action Button */}
      <Button
        onClick={onAllow}
        className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-3 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
      >
        {t('onboarding.notificationsButton')}
      </Button>
    </div>
  );
};

const WelcomeStepContent: React.FC<{
  onGetStarted: () => void;
}> = ({ onGetStarted }) => {
  const { t } = useTypedLanguage();

  // Конфетти анимация
  const confettiParticles = Array.from({ length: 12 }, (_, i) => (
    <motion.div
      key={i}
      className={`absolute w-2 h-2 ${
        i % 4 === 0 ? 'bg-yellow-400' :
        i % 4 === 1 ? 'bg-pink-400' :
        i % 4 === 2 ? 'bg-blue-400' : 'bg-green-400'
      } rounded-full`}
      initial={{ 
        opacity: 0,
        scale: 0,
        x: 0,
        y: 0
      }}
      animate={{
        opacity: [0, 1, 0],
        scale: [0, 1, 0.5],
        x: Math.random() * 200 - 100,
        y: Math.random() * -150 - 50,
        rotate: Math.random() * 360
      }}
      transition={{
        duration: 2,
        delay: i * 0.1,
        repeat: Infinity,
        repeatDelay: 3
      }}
    />
  ));

  return (
    <div className="flex flex-col items-center justify-center h-full space-y-8 relative overflow-hidden">
      {/* Confetti */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="relative w-full h-full flex items-center justify-center">
          {confettiParticles}
        </div>
      </div>

      {/* Success Icon */}
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ 
          duration: 0.8,
          delay: 0.2,
          type: "spring",
          stiffness: 200
        }}
        className="relative"
      >
        <div className="w-32 h-32 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center shadow-2xl relative">
          <motion.span
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="text-6xl"
          >
            ✅
          </motion.span>
          
          {/* Glow effect */}
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-br from-green-500 to-blue-500 opacity-30 blur-xl"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
      </motion.div>

      {/* Features Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="space-y-3"
      >
        <div className="flex items-center space-x-3 text-green-400">
          <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-xs">✓</span>
          </div>
          <span className="text-sm">Real-time safety alerts</span>
        </div>
        
        <div className="flex items-center space-x-3 text-green-400">
          <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-xs">✓</span>
          </div>
          <span className="text-sm">Interactive community map</span>
        </div>
        
        <div className="flex items-center space-x-3 text-green-400">
          <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-xs">✓</span>
          </div>
          <span className="text-sm">Connect with your community</span>
        </div>
      </motion.div>

      {/* Welcome Message */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="text-center"
      >
        <p className="text-gray-400 text-sm">
          Welcome to the RADAR Community! 🛡️
        </p>
      </motion.div>
    </div>
  );
};

export default OnboardingFlowNew; 