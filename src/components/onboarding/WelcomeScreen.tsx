import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  const { t } = useTypedLanguage();

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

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
    <div className="min-h-[calc(100vh-120px)] flex flex-col justify-center items-center px-6 py-8 relative overflow-hidden">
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
        className="mb-8"
      >
        <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center shadow-2xl relative">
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

      {/* Content */}
      <motion.div
        {...fadeInUp}
        className="text-center max-w-sm mx-auto"
      >
        <h1 className="text-4xl font-bold text-white mb-6">
          {t('onboarding.welcomeTitle')}
        </h1>
        
        <p className="text-gray-300 text-lg leading-relaxed mb-8">
          {t('onboarding.welcomeDescription')}
        </p>
      </motion.div>

      {/* Features Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="mb-8 space-y-3"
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

      {/* Get Started Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="w-full max-w-sm"
      >
        <Button
          onClick={onGetStarted}
          className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 text-lg"
        >
          {t('onboarding.welcomeButton')}
        </Button>
      </motion.div>

      {/* Welcome Message */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="mt-6 text-center"
      >
        <p className="text-gray-400 text-sm">
          Welcome to the RADAR Community! 🛡️
        </p>
      </motion.div>
    </div>
  );
};

export default WelcomeScreen; 