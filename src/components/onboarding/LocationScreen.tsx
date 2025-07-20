import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';

interface LocationScreenProps {
  onAllow: () => void;
  onSkip: () => void;
}

const LocationScreen: React.FC<LocationScreenProps> = ({ onAllow, onSkip }) => {
  const { t } = useTypedLanguage();

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5 }
  };

  return (
    <div className="min-h-[calc(100vh-120px)] flex flex-col justify-center items-center px-6 py-8">
      {/* Icon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="mb-8"
      >
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-2xl">
          <span className="text-4xl">🧭</span>
        </div>
      </motion.div>

      {/* Content */}
      <motion.div
        {...fadeInUp}
        className="text-center max-w-sm mx-auto"
      >
        <h1 className="text-3xl font-bold text-white mb-6">
          {t('onboarding.locationTitle')}
        </h1>
        
        <p className="text-gray-300 text-lg leading-relaxed mb-8">
          {t('onboarding.locationDescription')}
        </p>
      </motion.div>

      {/* Visual Demo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="mb-8"
      >
        <div className="relative w-48 h-32 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg border border-gray-700 flex items-center justify-center">
          {/* Mock Map */}
          <div className="absolute inset-2 bg-gradient-to-br from-blue-900/30 to-green-900/30 rounded"></div>
          
          {/* Mock Location Pin */}
          <motion.div
            animate={{ y: [-2, 2, -2] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-2xl"
          >
            📍
          </motion.div>
          
          {/* Mock Alert */}
          <div className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
        </div>
      </motion.div>

      {/* Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="w-full max-w-sm space-y-4"
      >
        <Button
          onClick={onAllow}
          className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-semibold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
        >
          {t('onboarding.locationButton')}
        </Button>
        
        <Button
          onClick={onSkip}
          variant="ghost"
          className="w-full text-gray-400 hover:text-white hover:bg-gray-800/50 py-3 rounded-xl transition-colors"
        >
          {t('onboarding.later')}
        </Button>
      </motion.div>
    </div>
  );
};

export default LocationScreen; 