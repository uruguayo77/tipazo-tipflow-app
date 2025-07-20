import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { toast } from '@/hooks/use-toast';
import { MapPin } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { motion, AnimatePresence } from 'framer-motion';

interface AlertRadiusDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentRadius?: number;
  onRadiusChange?: (radius: number) => void;
}

const AlertRadiusDialog: React.FC<AlertRadiusDialogProps> = ({
  isOpen,
  onClose,
  currentRadius,
  onRadiusChange
}) => {
  const { t } = useLanguage();
  const [radius, setRadius] = useState([1000]); // Default 1km

  useEffect(() => {
    // Use currentRadius prop if provided, otherwise load from localStorage
    if (currentRadius) {
      setRadius([currentRadius]);
    } else {
    const savedRadius = localStorage.getItem('alertRadius');
    if (savedRadius) {
      setRadius([parseInt(savedRadius)]);
    }
    }
  }, [currentRadius, isOpen]);

  const handleSave = () => {
    // Save radius to localStorage
    localStorage.setItem('alertRadius', radius[0].toString());
    
    // Call callback if provided
    if (onRadiusChange) {
      onRadiusChange(radius[0]);
    }
    
    // Dispatch custom event to notify other components
    window.dispatchEvent(new CustomEvent('alertRadiusUpdated'));
    
    toast({
      title: t('radiusUpdated'),
      description: t('radiusUpdateMessage'),
      variant: "default",
      duration: 3000,
      className: "bg-card border-border",
    });
    
    onClose();
  };

  const formatDistance = (meters: number) => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)} km`;
    }
    return `${meters} ${t('meters')}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
    <Dialog open={isOpen} onOpenChange={onClose}>
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 32 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <DialogContent 
              className="bg-[#1e2327] border-border/50 rounded-3xl shadow-2xl"
              style={{
                background: '#1e2327',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05)',
              }}
            >
        <DialogHeader>
          <DialogTitle className="text-white flex items-center">
                  <motion.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, ease: "easeInOut" }}
                  >
                    <MapPin className="w-5 h-5 mr-2 text-white" />
                  </motion.div>
            {t('setAlertRadius')}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="space-y-4">
            <Label className="text-white">
              {t('radiusInMeters')}
            </Label>
            
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-warning">
                  {formatDistance(radius[0])}
                </div>
                <div className="text-sm text-gray-400">
                  {t('currentRadius')}
                </div>
              </div>
              
              <Slider
                value={radius}
                onValueChange={setRadius}
                max={5000}
                min={100}
                step={100}
                className="w-full"
              />
              
              <div className="flex justify-between text-xs text-gray-400">
                <span>100m</span>
                <span>2.5km</span>
                <span>5km</span>
              </div>
            </div>
            
            <div className="text-sm text-gray-400 text-center">
              {t('alertRadiusDesc')}
            </div>
          </div>

          {/* Action buttons */}
                <div className="flex gap-3">
                  <motion.div
                    className="flex-1"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
            <Button
              onClick={handleSave}
                      className="w-full bg-green-600 hover:bg-green-700 text-white rounded-xl"
            >
              {t('saveChanges')}
            </Button>
                  </motion.div>
                  <motion.div
                    className="flex-1"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
            <Button
              onClick={onClose}
              variant="outline"
                      className="w-full border-border text-white rounded-xl"
            >
              {t('cancel')}
            </Button>
                  </motion.div>
          </div>
        </div>
      </DialogContent>
          </motion.div>
    </Dialog>
      )}
    </AnimatePresence>
  );
};

export default AlertRadiusDialog;
