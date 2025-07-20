import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface MockMapWithToastProps {
  className?: string;
}

const MockMapWithToast: React.FC<MockMapWithToastProps> = ({ className }) => {
  const { t } = useLanguage();
  
  // Случайное сообщение из списка demo incidents
  const demoIncidents = t('demoIncidents') as string[];
  const randomIncident = demoIncidents[Math.floor(Math.random() * demoIncidents.length)];

  return (
    <div className={`flex flex-col items-center space-y-6 ${className}`}>
      {/* Mock Map Circle */}
      <div className="relative">
        <div className="w-64 h-64 rounded-full overflow-hidden bg-gradient-radial from-gray-700/30 to-gray-900/70 backdrop-blur-sm border border-white/10">
          {/* Animated Radius */}
          <motion.div 
            className="absolute inset-4 border-2 border-primary/50 rounded-full"
            animate={{ 
              scale: [1, 1.1, 1],
              opacity: [0.3, 0.6, 0.3]
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          
          {/* Secondary Radius */}
          <motion.div 
            className="absolute inset-8 border border-primary/30 rounded-full"
            animate={{ 
              scale: [1, 1.15, 1],
              opacity: [0.2, 0.4, 0.2]
            }}
            transition={{ 
              duration: 2.5, 
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.5
            }}
          />

          {/* User Location (Center) */}
          <motion.div 
            className="absolute top-1/2 left-1/2 w-4 h-4 bg-warning rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-lg"
            animate={{ 
              scale: [1, 1.2, 1],
              boxShadow: ['0 0 0 0 rgba(245, 158, 11, 0.7)', '0 0 0 10px rgba(245, 158, 11, 0)', '0 0 0 0 rgba(245, 158, 11, 0.7)']
            }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <MapPin className="w-3 h-3 text-white absolute top-0.5 left-0.5" />
          </motion.div>

          {/* Danger Point */}
          <motion.div 
            className="absolute top-1/3 right-1/3 w-5 h-5 bg-danger rounded-full flex items-center justify-center shadow-lg"
            animate={{ 
              scale: [1, 1.3, 1],
              rotate: [0, 10, -10, 0]
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1
            }}
          >
            <span className="text-white text-xs font-bold">?</span>
          </motion.div>

          {/* Additional danger points */}
          <motion.div 
            className="absolute bottom-1/4 left-1/4 w-3 h-3 bg-danger/70 rounded-full"
            animate={{ 
              opacity: [0.5, 1, 0.5]
            }}
            transition={{ 
              duration: 1.8, 
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.3
            }}
          />
        </div>
      </div>

      {/* System Toast Notification */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
        className="w-full max-w-sm"
      >
        <div className="bg-black/90 backdrop-blur-sm rounded-2xl px-4 py-3 shadow-2xl border border-white/10">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-danger rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium leading-relaxed">
                {randomIncident}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MockMapWithToast; 