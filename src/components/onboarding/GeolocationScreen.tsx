import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import MockMapWithToast from './MockMapWithToast';
import PermissionButton from './PermissionButton';

interface GeolocationScreenProps {
  onNext: () => void;
}

const GeolocationScreen: React.FC<GeolocationScreenProps> = ({ onNext }) => {
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);

  const requestGeolocation = async () => {
    setIsLoading(true);
    
    try {
      // Request geolocation permission
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
      });

      // Save permission and location data
      localStorage.setItem('geolocation_granted', 'true');
      localStorage.setItem('user_location', JSON.stringify({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        timestamp: Date.now()
      }));

      toast.success('Location access granted!');
      
      // Small delay for better UX
      setTimeout(() => {
        onNext();
      }, 500);

    } catch (error) {
      console.error('Geolocation error:', error);
      
      // Graceful fallback - continue without geolocation
      localStorage.setItem('geolocation_granted', 'denied');
      
      toast.error('Location access denied. You can continue without location services.');
      
      // Still proceed to next screen after a delay
      setTimeout(() => {
        onNext();
      }, 1500);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-black flex flex-col justify-between p-6 text-white"
    >
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="text-center pt-12 pb-8"
      >
        <h1 className="text-3xl font-bold mb-4">
          {t('allowLocationAccess')}
        </h1>
        <p className="text-gray-300 text-lg leading-relaxed px-4">
          {t('locationPermissionDesc')}
        </p>
      </motion.div>

      {/* Mock Map and Toast */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="flex-1 flex items-center justify-center"
      >
        <MockMapWithToast />
      </motion.div>

      {/* Continue Button */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="pb-8"
      >
        <PermissionButton
          onClick={requestGeolocation}
          loading={isLoading}
          disabled={isLoading}
        >
          {t('continue')}
        </PermissionButton>
      </motion.div>
    </motion.div>
  );
};

export default GeolocationScreen; 