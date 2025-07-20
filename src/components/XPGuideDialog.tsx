import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/contexts/LanguageContext';
import { XPService, LevelInfo } from '@/services/xpService';

interface XPGuideDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const XPGuideDialog: React.FC<XPGuideDialogProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();
  
  // Add error handling for XP service
  let levels: any[] = [];
  let xpRewards: any = {};
  
  try {
    const xpService = XPService.getInstance();
    levels = xpService.getAllLevels();
    xpRewards = xpService.getXPRewards();
  } catch (error) {
    console.error('Error initializing XP service:', error);
    // Fallback values с новыми реалистичными значениями
    levels = [];
    xpRewards = {
      report_created: 2,        // обновлено с 10
      report_with_photo: 1,     // обновлено с 15  
      report_confirmed: 1,      // обновлено с 5
      chat_message: 1,          // обновлено с 2
      first_responder: 3,       // обновлено с 25
      daily_login: 1,           // обновлено с 5
      profile_updated: 1,       // обновлено с 10
      community_participation: 1 // обновлено с 8
    };
  }

  const getLevelGradient = (level: number): string => {
    switch (level) {
      case 1: return 'from-gray-500 to-gray-600';
      case 2: return 'from-blue-500 to-blue-600';
      case 3: return 'from-green-500 to-green-600';
      case 4: return 'from-purple-500 to-purple-600';
      case 5: return 'from-yellow-500 to-yellow-600';
      case 6: return 'from-red-500 to-red-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getLevelName = (levelName: string): string => {
    // Маппинг названий уровней на ключи переводов
    const levelKeyMap: { [key: string]: string } = {
      'Observador': 'observador',
      'Reportero': 'reportero', 
      'Radar Ciudadano': 'radarCiudadano',
      'Vigilante': 'vigilante',
      'Patrullero': 'patrullero',
      'Comandante': 'comandante'
    };
    
    const levelKey = levelKeyMap[levelName];
    return levelKey ? t(levelKey) : levelName;
  };

  const xpActivities = [
    {
      action: 'report_created',
      xp: xpRewards.report_created,
      title: t('createReport'),
      description: t('createReportDesc'),
      icon: '📍',
      tips: t('createReportTip')
    },
    {
      action: 'report_with_photo',
      xp: xpRewards.report_with_photo,
      title: t('addPhoto'),
      description: t('addPhotoDesc'),
      icon: '📷',
      tips: t('addPhotoTip')
    },
    {
      action: 'report_confirmed',
      xp: xpRewards.report_confirmed,
      title: t('confirmReport'),
      description: t('confirmReportDesc'),
      icon: '✅',
      tips: t('confirmReportTip')
    },
    {
      action: 'chat_message',
      xp: xpRewards.chat_message,
      title: t('chatParticipation'),
      description: t('chatParticipationDesc'),
      icon: '💬',
      tips: t('chatParticipationTip')
    },
    {
      action: 'first_responder',
      xp: xpRewards.first_responder,
      title: t('quickResponseTitle'),
      description: t('quickResponseDesc'),
      icon: '🚨',
      tips: t('quickResponseTip')
    },
    {
      action: 'daily_login',
      xp: xpRewards.daily_login,
      title: t('dailyLogin'),
      description: t('dailyLoginDesc'),
      icon: '📅',
      tips: t('dailyLoginTip')
    },
    {
      action: 'profile_updated',
      xp: xpRewards.profile_updated,
      title: t('profileUpdate'),
      description: t('profileUpdateDesc'),
      icon: '👤',
      tips: t('profileUpdateTip')
    },
    {
      action: 'community_participation',
      xp: xpRewards.community_participation,
      title: t('communityParticipation'),
      description: t('communityParticipationDesc'),
      icon: '🤝',
      tips: t('communityParticipationTip')
    }
  ];

  const badges = [
    { emoji: '📍', name: t('firstReportBadge'), condition: t('firstReportCondition') },
    { emoji: '🧨', name: t('dangerHunterBadge'), condition: t('dangerHunterCondition') },
    { emoji: '🗺️', name: t('urbanExplorerBadge'), condition: t('urbanExplorerCondition') },
    { emoji: '📢', name: t('communityVoiceBadge'), condition: t('communityVoiceCondition') },
    { emoji: '📷', name: t('visualEyeBadge'), condition: t('visualEyeCondition') },
    { emoji: '🛡️', name: t('localProtectorBadge'), condition: t('localProtectorCondition') },
    { emoji: '🔄', name: t('consistentBadge'), condition: t('consistentCondition') },
    { emoji: '🧠', name: t('advisorBadge'), condition: t('advisorCondition') },
    { emoji: '👑', name: t('radarEliteBadge'), condition: t('radarEliteCondition') }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-dark border-border max-w-4xl max-h-[85vh] overflow-y-auto w-[95vw] sm:w-full">
        <DialogHeader>
          <DialogTitle className="text-white text-xl flex items-center gap-2">
            <span className="text-2xl">🎯</span>
            {t('xpGuideTitle')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 text-white">
          {/* Объяснение системы XP */}
          <Card className="bg-card/50 border-border">
            <CardHeader>
              <CardTitle className="text-blue-400 flex items-center gap-2">
                <span>💎</span>
                {t('whatIsXP')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-gray-300">
                {t('xpExplanation')}
              </p>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                <p className="text-blue-300 text-sm">
                  <strong>{t('whyLevels')}</strong> {t('whyLevelsDesc')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Система уровней */}
          <Card className="bg-card/50 border-border">
            <CardHeader>
              <CardTitle className="text-purple-400 flex items-center gap-2">
                <span>🏆</span>
                {t('levelSystem')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {levels.map((level) => (
                  <div key={level.level} className="flex items-center gap-3 p-3 bg-dark/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <Badge className={`bg-gradient-to-r ${getLevelGradient(level.level)} text-white border-0 text-xs sm:text-sm`}>
                        <span className="mr-1">{level.emoji}</span>
                        Lvl {level.level}
                      </Badge>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white text-sm sm:text-base">{getLevelName(level.name)}</div>
                      <div className="text-xs sm:text-sm text-gray-400">
                        {level.minXP === 0 ? '0' : level.minXP.toLocaleString()}+ XP
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Способы получения XP */}
          <Card className="bg-card/50 border-border">
            <CardHeader>
              <CardTitle className="text-green-400 flex items-center gap-2">
                <span>⭐</span>
                {t('howToEarnXPSection')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {xpActivities.map((activity, index) => (
                  <div key={index} className="bg-dark/50 rounded-lg p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <span className="text-xl">{activity.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="font-medium text-white text-sm sm:text-base">{activity.title}</div>
                          <Badge className="bg-green-600 text-white text-xs flex-shrink-0">
                            +{activity.xp} XP
                          </Badge>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-300 mb-2">{activity.description}</p>
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-2">
                          <p className="text-yellow-300 text-xs leading-relaxed">
                            <strong>💡 {t('tips')}:</strong> {activity.tips}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Система бейджей */}
          <Card className="bg-card/50 border-border">
            <CardHeader>
              <CardTitle className="text-yellow-400 flex items-center gap-2">
                <span>🏅</span>
                {t('badgeSystem')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300">
                {t('badgeSystemDesc')}
              </p>
              <div className="space-y-3">
                {badges.map((badge, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-dark/50 rounded-lg">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">{badge.emoji}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white text-sm sm:text-base">{badge.name}</div>
                      <div className="text-xs sm:text-sm text-gray-400 mt-1 leading-relaxed">{badge.condition}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Советы по быстрому прогрессу */}
          <Card className="bg-gradient-to-r from-orange-500/10 to-red-500/10 border-orange-500/30">
            <CardHeader>
              <CardTitle className="text-orange-400 flex items-center gap-2">
                <span>🚀</span>
                {t('tipsForProgress')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-white text-sm sm:text-base">🎯 {t('dailyActivity')}</h4>
                  <ul className="text-xs sm:text-sm text-gray-300 space-y-1 leading-relaxed">
                    {Array.isArray(t('dailyActivityTips')) ? t('dailyActivityTips').map((tip, index) => (
                      <li key={index}>{tip}</li>
                    )) : (
                      <li>{t('dailyActivityTips')}</li>
                    )}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-white text-sm sm:text-base">📸 {t('qualityReports')}</h4>
                  <ul className="text-xs sm:text-sm text-gray-300 space-y-1 leading-relaxed">
                    {Array.isArray(t('qualityReportsTips')) ? t('qualityReportsTips').map((tip, index) => (
                      <li key={index}>{tip}</li>
                    )) : (
                      <li>{t('qualityReportsTips')}</li>
                    )}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-white text-sm sm:text-base">🤝 {t('communityHelp')}</h4>
                  <ul className="text-xs sm:text-sm text-gray-300 space-y-1 leading-relaxed">
                    {Array.isArray(t('communityHelpTips')) ? t('communityHelpTips').map((tip, index) => (
                      <li key={index}>{tip}</li>
                    )) : (
                      <li>{t('communityHelpTips')}</li>
                    )}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium text-white text-sm sm:text-base">⚡ {t('quickResponse')}</h4>
                  <ul className="text-xs sm:text-sm text-gray-300 space-y-1 leading-relaxed">
                    {Array.isArray(t('quickResponseTips')) ? t('quickResponseTips').map((tip, index) => (
                      <li key={index}>{tip}</li>
                    )) : (
                      <li>{t('quickResponseTips')}</li>
                    )}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Призыв к действию */}
          <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/30">
            <CardContent className="text-center py-6">
              <h3 className="text-xl font-bold text-white mb-2">🎉 {t('startNow')}</h3>
              <p className="text-gray-300 mb-4">
                {t('startNowDesc')}
              </p>
              <div className="flex justify-center">
                <Badge className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 text-sm">
                  {t('goodLuck')}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default XPGuideDialog; 