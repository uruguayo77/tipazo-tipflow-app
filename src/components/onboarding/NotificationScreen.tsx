import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';

interface NotificationScreenProps {
  onAllow: () => void;
  onSkip: () => void;
}

const NotificationScreen: React.FC<NotificationScreenProps> = ({ onAllow, onSkip }) => {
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
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center shadow-2xl">
          <motion.span
            animate={{ rotate: [-5, 5, -5] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="text-4xl"
    >
            🔔
          </motion.span>
        </div>
      </motion.div>

      {/* Content */}
      <motion.div 
        {...fadeInUp}
        className="text-center max-w-sm mx-auto"
      >
        <h1 className="text-3xl font-bold text-white mb-6">
          {t('onboarding.notificationsTitle')}
        </h1>
        
        <p className="text-gray-300 text-lg leading-relaxed mb-8">
          {t('onboarding.notificationsDescription')}
        </p>
      </motion.div>

      {/* Visual Demo */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="mb-8"
      >
        <div className="relative w-64 max-w-full">
          {/* Mock Phone */}
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-4 border border-gray-700">
            {/* Mock Notification */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-lg p-3 mb-2"
            >
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-orange-500 rounded-full flex items-center justify-center">
                  <span className="text-sm">🛡️</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-sm font-medium">RADAR Alert</div>
                  <div className="text-gray-300 text-xs truncate">Incident reported nearby</div>
                </div>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              </div>
            </motion.div>
          </div>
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
          className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
        >
          {t('onboarding.notificationsButton')}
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

export default NotificationScreen; 