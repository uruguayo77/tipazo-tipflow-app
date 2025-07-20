import { useCallback } from 'react';
import { XPService } from '@/services/xpService';
import { BadgeService } from '@/services/badgeService';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export const useXPSystem = () => {
  const { user } = useAuth();
  const xpService = XPService.getInstance();
  const badgeService = BadgeService.getInstance();

  // Начислить XP и проверить бейджи
  const awardXP = useCallback(async (
    actionType: 'report_created' | 'report_confirmed' | 'report_with_photo' | 'chat_message' | 'first_responder' | 'daily_login' | 'profile_updated' | 'community_participation',
    referenceId?: string,
    customAmount?: number
  ) => {
    if (!user) return false;

    try {
      // Начисляем XP
      const success = await xpService.addXP(user.id, actionType, referenceId, customAmount);
      
      if (success) {
        // Проверяем и присваиваем автоматические бейджи
        await badgeService.checkAndAwardAutoBadges(user.id);
        
        // Показываем уведомление о получении XP
        const xpAmount = customAmount || xpService.getXPRewards()[actionType] || 0;
        
        toast({
          title: `+${xpAmount} XP`,
          description: getActionDescription(actionType),
          duration: 2000,
        });

        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error awarding XP:', error);
      return false;
    }
  }, [user, xpService, badgeService]);

  // Начислить XP за создание репорта
  const awardReportCreatedXP = useCallback(async (reportId: string, hasPhotos: boolean = false) => {
    if (!user) return;

    // Базовый XP за создание репорта
    await awardXP('report_created', reportId);
    
    // Дополнительный XP за добавление фото
    if (hasPhotos) {
      await awardXP('report_with_photo', reportId);
    }
  }, [user, awardXP]);

  // Начислить XP за подтверждение репорта
  const awardReportConfirmedXP = useCallback(async (reportId: string) => {
    await awardXP('report_confirmed', reportId);
  }, [awardXP]);

  // Начислить XP за сообщение в чате
  const awardChatMessageXP = useCallback(async (messageId: string) => {
    await awardXP('chat_message', messageId);
  }, [awardXP]);

  // Начислить XP за обновление профиля
  const awardProfileUpdateXP = useCallback(async () => {
    await awardXP('profile_updated');
  }, [awardXP]);

  // Начислить XP за ежедневный вход
  const awardDailyLoginXP = useCallback(async () => {
    if (!user) return;

    // Проверяем, получал ли пользователь XP за вход сегодня
    const today = new Date().toDateString();
    const lastLogin = localStorage.getItem(`lastLoginXP_${user.id}`);
    
    if (lastLogin !== today) {
      await awardXP('daily_login');
      localStorage.setItem(`lastLoginXP_${user.id}`, today);
    }
  }, [user, awardXP]);

  // Получить описание действия для уведомления
  const getActionDescription = (actionType: string): string => {
    switch (actionType) {
      case 'report_created':
        return 'За создание репорта';
      case 'report_confirmed':
        return 'За подтверждение репорта';
      case 'report_with_photo':
        return 'За добавление фото';
      case 'chat_message':
        return 'За сообщение в чате';
      case 'first_responder':
        return 'За быструю реакцию';
      case 'daily_login':
        return 'За ежедневный вход';
      case 'profile_updated':
        return 'За обновление профиля';
      case 'community_participation':
        return 'За участие в сообществе';
      default:
        return 'За активность';
    }
  };

  // Получить текущую статистику пользователя
  const getUserStats = useCallback(async () => {
    if (!user) return null;
    
    return await xpService.getUserStats(user.id);
  }, [user, xpService]);

  // Получить бейджи пользователя
  const getUserBadges = useCallback(async () => {
    if (!user) return [];
    
    return await badgeService.getUserBadges(user.id);
  }, [user, badgeService]);

  return {
    awardXP,
    awardReportCreatedXP,
    awardReportConfirmedXP,
    awardChatMessageXP,
    awardProfileUpdateXP,
    awardDailyLoginXP,
    getUserStats,
    getUserBadges
  };
}; 