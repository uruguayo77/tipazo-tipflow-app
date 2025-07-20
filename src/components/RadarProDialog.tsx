import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown, Zap, Shield, Globe, MessageCircle, BarChart3, Heart, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface RadarProDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const RadarProDialog: React.FC<RadarProDialogProps> = ({ open, onOpenChange }) => {
  const { t } = useLanguage();

  const features = [
    {
      icon: <Zap className="w-5 h-5 text-yellow-400" />,
      title: t('trafficAlerts'),
      description: t('trafficAlertsDesc'),
      highlight: true
    },
    {
      icon: <BarChart3 className="w-5 h-5 text-blue-400" />,
      title: t('advancedHeatmap'),
      description: t('advancedHeatmapDesc'),
      highlight: true
    },
    {
      icon: <Shield className="w-5 h-5 text-green-400" />,
      title: t('smartNotifications'),
      description: t('smartNotificationsDesc'),
      highlight: false
    },
    {
      icon: <MessageCircle className="w-5 h-5 text-purple-400" />,
      title: t('communityFeatures'),
      description: t('communityFeaturesDesc'),
      highlight: false
    },
    {
      icon: <Crown className="w-5 h-5 text-amber-400" />,
      title: t('adminTools'),
      description: t('adminToolsDesc'),
      highlight: false
    },
    {
      icon: <Globe className="w-5 h-5 text-cyan-400" />,
      title: t('multiLanguage'),
      description: t('multiLanguageDesc'),
      highlight: false
    },
    {
      icon: <Heart className="w-5 h-5 text-red-400" />,
      title: t('premiumSupport'),
      description: t('premiumSupportDesc'),
      highlight: false
    },
    {
      icon: <CheckCircle className="w-5 h-5 text-emerald-400" />,
      title: t('noAds'),
      description: t('noAdsDesc'),
      highlight: false
    }
  ];

  const handleSubscribe = () => {
    // Здесь будет логика подписки
    console.log('Subscribe to Radar Pro');
    // Пока просто закрываем диалог
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-dark border-border max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Crown className="w-8 h-8 text-yellow-400" />
            <DialogTitle className="text-2xl bg-gradient-to-r from-yellow-400 to-amber-500 bg-clip-text text-transparent font-bold">
              {t('radarPro')}
            </DialogTitle>
            <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-black text-sm px-3 py-1">
              PRO
            </Badge>
          </div>
          <DialogDescription className="text-gray-300 text-base">
            {t('radarProDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Premium Features Section */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              {t('radarProFeatures')}
            </h3>
            
            <div className="grid gap-4">
              {features.map((feature, index) => (
                <div 
                  key={index}
                  className={`p-4 rounded-lg border transition-all duration-200 ${
                    feature.highlight 
                      ? 'bg-gradient-to-r from-yellow-600/10 to-amber-600/10 border-yellow-500/30' 
                      : 'bg-card/50 border-border hover:border-border/70'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {feature.icon}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-white mb-1 flex items-center gap-2">
                        {feature.title}
                        {feature.highlight && (
                          <Badge className="bg-yellow-500/20 text-yellow-400 text-xs px-2 py-0.5">
                            NEW
                          </Badge>
                        )}
                      </h4>
                      <p className="text-sm text-gray-400">{feature.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Section */}
          <div className="bg-gradient-to-br from-yellow-600/10 via-amber-600/10 to-orange-600/10 border border-yellow-500/30 rounded-lg p-6">
            <div className="text-center mb-4">
              <h3 className="text-lg font-semibold text-white mb-2">{t('premiumSubscription')}</h3>
              <div className="flex items-center justify-center gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-400">{t('monthlyPrice')}</div>
                  <div className="text-sm text-yellow-300">{t('freeTrial')}</div>
                </div>
                <div className="text-gray-400">or</div>
                <div className="text-center">
                  <div className="text-xl font-semibold text-green-400">{t('yearlyPrice')}</div>
                  <div className="text-sm text-green-300">Save 16%</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Button
                onClick={handleSubscribe}
                className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-black font-semibold text-base py-3"
              >
                <Crown className="w-5 h-5 mr-2" />
                {t('subscribeNow')}
              </Button>
              
              <div className="text-center">
                <p className="text-xs text-gray-400">
                  {t('freeTrial')} • Cancel anytime • No commitment
                </p>
              </div>
            </div>
          </div>

          {/* Benefits Summary */}
          <div className="bg-card/30 border border-border rounded-lg p-4">
            <h4 className="font-medium text-white mb-3">What you get with Radar Pro:</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Real-time traffic alerts
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Advanced heatmap
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Smart AI notifications
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Premium support
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                No advertisements
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Admin tools access
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RadarProDialog; 