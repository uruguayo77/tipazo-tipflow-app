import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@heroui/react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface BadgeDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  badge: {
    id: string;
    code: string;
    name: string;
    description: string;
    emoji: string;
    rarity: string;
    earned: boolean;
    earnedAt: string | null;
  } | null;
}

const BadgeDetailDialog: React.FC<BadgeDetailDialogProps> = ({
  isOpen,
  onClose,
  badge
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [realProgress, setRealProgress] = useState<{ [key: string]: number }>({});

  // Загружаем реальный прогресс пользователя
  useEffect(() => {
    if (!user || !badge || badge.earned) return;
    
    const loadRealProgress = async () => {
      try {
        // Получаем статистику пользователя для расчета прогресса
        const [
          { count: reportsCount },
          { count: confirmationsCount },
          { data: incidentsWithPhotos }
        ] = await Promise.all([
          supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
          supabase.from('incident_confirmations').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
          supabase.from('incidents').select('photos').eq('user_id', user.id)
        ]);

        // Подсчитываем фото
        let photosCount = 0;
        incidentsWithPhotos?.forEach(incident => {
          if (incident.photos && Array.isArray(incident.photos)) {
            photosCount += incident.photos.length;
          }
        });

        // TODO: Добавить подсчет уникальных районов и дней активности
        const uniqueAreas = Math.min(reportsCount || 0, 3); // Примерный расчет
        const consecutiveDays = 1; // TODO: Реализовать подсчет

        setRealProgress({
          reports: reportsCount || 0,
          confirmations: confirmationsCount || 0,
          photos: photosCount,
          areas: uniqueAreas,
          days: consecutiveDays
        });
      } catch (error) {
        console.error('Error loading real progress:', error);
      }
    };

    loadRealProgress();
  }, [user, badge]);

  if (!badge) return null;

  // Получаем информацию о XP и прогрессе для каждого бейджа (реалистичные значения)
  const getBadgeInfo = (code: string) => {
    const badgeInfoMap: { [key: string]: { xp: number; condition: string; progress: number; maxProgress: number } } = {
      'first_report': { 
        xp: 2, // за первый отчет
        condition: t('firstReportCondition'),
        progress: badge.earned ? 1 : Math.min(realProgress.reports || 0, 1),
        maxProgress: 1
      },
      'danger_hunter': { 
        xp: 2, // награда за бейдж
        condition: t('dangerHunterCondition'),
        progress: badge.earned ? 3 : Math.min(realProgress.reports || 0, 3),
        maxProgress: 3
      },
      'urban_explorer': { 
        xp: 3, // награда за исследование
        condition: t('urbanExplorerCondition'),
        progress: badge.earned ? 3 : Math.min(realProgress.areas || 0, 3),
        maxProgress: 3
      },
      'community_voice': { 
        xp: 3, // награда за активность
        condition: t('communityVoiceCondition'),
        progress: badge.earned ? 10 : Math.min(realProgress.confirmations || 0, 10),
        maxProgress: 10
      },
      'visual_eye': { 
        xp: 2, // награда за фото
        condition: t('visualEyeCondition'),
        progress: badge.earned ? 5 : Math.min(realProgress.photos || 0, 5),
        maxProgress: 5
      },
      'local_protector': { 
        xp: 5, // редкий бейдж
        condition: t('localProtectorCondition'),
        progress: badge.earned ? 1 : 0, // TODO: реализовать логику первого ответчика
        maxProgress: 1
      },
      'consistent': { 
        xp: 3, // награда за постоянство
        condition: t('consistentCondition'),
        progress: badge.earned ? 7 : Math.min(realProgress.days || 0, 7),
        maxProgress: 7
      },
      'advisor': { 
        xp: 5, // награда за вклад
        condition: t('advisorCondition'),
        progress: badge.earned ? 1 : 0, // TODO: реализовать систему предложений
        maxProgress: 1
      },
      'radar_elite': { 
        xp: 10, // легендарный бейдж
        condition: t('radarEliteCondition'),
        progress: badge.earned ? 1 : 0, // TODO: проверить уровень
        maxProgress: 1
      }
    };

    return badgeInfoMap[code] || { xp: 2, condition: 'Unknown condition', progress: 0, maxProgress: 1 };
  };

  const badgeInfo = getBadgeInfo(badge.code);

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      case 'epic': return 'bg-purple-600 text-purple-200';
      case 'rare': return 'bg-blue-600 text-blue-200';
      case 'uncommon': return 'bg-green-600 text-green-200';
      default: return 'bg-gray-600 text-gray-200';
    }
  };

  const getRarityGlow = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'shadow-2xl shadow-yellow-500/50';
      case 'epic': return 'shadow-xl shadow-purple-500/30';
      case 'rare': return 'shadow-lg shadow-blue-500/20';
      case 'uncommon': return 'shadow-md shadow-green-500/20';
      default: return '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-dark border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white text-center">
            {t('badgeDetails')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Badge Icon & Name */}
          <div className="text-center">
            <div className={`inline-block p-4 rounded-2xl ${getRarityGlow(badge.rarity)} ${
              badge.earned ? 'bg-gradient-to-br from-card/60 to-card/40' : 'bg-gray-900/50'
            }`}>
              <div className={`text-6xl transition-all duration-300 ${
                badge.earned ? 'filter-none animate-pulse' : 'grayscale brightness-50'
              }`}>
                {badge.emoji}
              </div>
            </div>
            
            <h3 className={`text-xl font-bold mt-3 ${
              badge.earned ? 'text-white' : 'text-gray-400'
            }`}>
              {badge.name}
            </h3>
            
            {/* Rarity Badge */}
            <Badge className={`mt-2 ${getRarityColor(badge.rarity)} font-medium`}>
              {badge.rarity.charAt(0).toUpperCase() + badge.rarity.slice(1)}
            </Badge>
          </div>

          {/* Status */}
          <div className="text-center">
            {badge.earned ? (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-green-400">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="font-medium">✅ {t('earned')}</span>
                </div>
                {badge.earnedAt && (
                  <div className="text-sm text-gray-400">
                    {t('earnedOn')}: {new Date(badge.earnedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-gray-400">
                  <div className="text-lg">🔒</div>
                  <span className="font-medium">{t('notEarnedYet')}</span>
                </div>
                <div className="text-sm text-gray-500">
                  {t('keepWorking')}
                </div>
              </div>
            )}
          </div>

          {/* XP Reward */}
          <div className="bg-gradient-to-r from-yellow-500/20 to-amber-500/20 rounded-lg p-3 border border-yellow-500/30">
            <div className="flex items-center justify-between">
              <span className="text-yellow-200 font-medium">{t('xpReward')}:</span>
              <div className="flex items-center gap-1">
                <span className="text-yellow-400 font-bold text-lg">+{badgeInfo.xp}</span>
                <span className="text-yellow-300 text-sm">XP</span>
              </div>
            </div>
          </div>

          {/* How to Earn */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold flex items-center gap-2">
              <span className="text-blue-400">🎯</span>
              {t('howToEarn')}
            </h4>
            <p className="text-gray-300 text-sm leading-relaxed">
              {badgeInfo.condition}
            </p>
          </div>

          {/* Progress Bar (for non-earned badges) */}
          {!badge.earned && badgeInfo.maxProgress > 1 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t('progress')}</span>
                <span className="text-gray-400">
                  {badgeInfo.progress} / {badgeInfo.maxProgress}
                </span>
              </div>
              <Progress
                value={(badgeInfo.progress / badgeInfo.maxProgress) * 100}
                className="h-2"
                classNames={{
                  track: "bg-gray-700",
                  indicator: "bg-gradient-to-r from-blue-500 to-purple-600"
                }}
              />
            </div>
          )}

          {/* Description */}
          <div className="bg-card/50 rounded-lg p-3 border border-border">
            <p className="text-gray-300 text-sm leading-relaxed">
              {badge.description}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BadgeDetailDialog;