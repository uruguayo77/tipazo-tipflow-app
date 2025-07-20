import { supabase } from '@/integrations/supabase/client';

export interface Badge {
  id: string;
  code: string;
  name_en: string;
  name_es: string;
  name_ru: string;
  description_en?: string;
  description_es?: string;
  description_ru?: string;
  emoji: string;
  category: string;
  auto_award: boolean;
  condition_type?: string;
  condition_value?: number;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  awarded_at: string;
  awarded_by?: string;
  reason?: string;
  badge?: Badge;
}

export class BadgeService {
  private static instance: BadgeService;

  static getInstance(): BadgeService {
    if (!BadgeService.instance) {
      BadgeService.instance = new BadgeService();
    }
    return BadgeService.instance;
  }

  // Получить все доступные бейджи
  async getAllBadges(): Promise<Badge[]> {
    try {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching badges:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getAllBadges:', error);
      return [];
    }
  }

  // Получить бейджи пользователя
  async getUserBadges(userId: string): Promise<UserBadge[]> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select(`
          *,
          badge:badge_id (*)
        `)
        .eq('user_id', userId)
        .order('awarded_at', { ascending: false });

      if (error) {
        console.error('Error fetching user badges:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getUserBadges:', error);
      return [];
    }
  }

  // Проверить, есть ли у пользователя определенный бейдж
  async userHasBadge(userId: string, badgeCode: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select('id')
        .eq('user_id', userId)
        .eq('badge_id', (
          await supabase
            .from('badges')
            .select('id')
            .eq('code', badgeCode)
            .single()
        ).data?.id)
        .single();

      return !error && !!data;
    } catch (error) {
      return false;
    }
  }

  // Присвоить бейдж пользователю
  async awardBadge(
    userId: string, 
    badgeCode: string, 
    awardedBy?: string, 
    reason?: string
  ): Promise<boolean> {
    try {
      // Получаем ID бейджа по коду
      const { data: badge, error: badgeError } = await supabase
        .from('badges')
        .select('id')
        .eq('code', badgeCode)
        .single();

      if (badgeError || !badge) {
        console.error('Badge not found:', badgeCode);
        return false;
      }

      // Проверяем, нет ли уже этого бейджа у пользователя
      const hasBadge = await this.userHasBadge(userId, badgeCode);
      if (hasBadge) {
        console.log('User already has this badge:', badgeCode);
        return true; // Не ошибка, просто уже есть
      }

      // Присваиваем бейдж
      const { error } = await supabase
        .from('user_badges')
        .insert({
          user_id: userId,
          badge_id: badge.id,
          awarded_by: awardedBy,
          reason: reason
        });

      if (error) {
        console.error('Error awarding badge:', error);
        return false;
      }

      console.log(`Awarded badge ${badgeCode} to user ${userId}`);
      return true;
    } catch (error) {
      console.error('Error in awardBadge:', error);
      return false;
    }
  }

  // Отозвать бейдж у пользователя (только для админов)
  async revokeBadge(userId: string, badgeCode: string): Promise<boolean> {
    try {
      // Получаем ID бейджа по коду
      const { data: badge, error: badgeError } = await supabase
        .from('badges')
        .select('id')
        .eq('code', badgeCode)
        .single();

      if (badgeError || !badge) {
        console.error('Badge not found:', badgeCode);
        return false;
      }

      // Удаляем бейдж у пользователя
      const { error } = await supabase
        .from('user_badges')
        .delete()
        .eq('user_id', userId)
        .eq('badge_id', badge.id);

      if (error) {
        console.error('Error revoking badge:', error);
        return false;
      }

      console.log(`Revoked badge ${badgeCode} from user ${userId}`);
      return true;
    } catch (error) {
      console.error('Error in revokeBadge:', error);
      return false;
    }
  }

  // Проверить и присвоить автоматические бейджи
  async checkAndAwardAutoBadges(userId: string): Promise<void> {
    try {
      // Получаем статистику пользователя для проверки условий
      const stats = await this.getUserStats(userId);
      
      // Получаем все автоматические бейджи
      const { data: autoBadges, error } = await supabase
        .from('badges')
        .select('*')
        .eq('auto_award', true);

      if (error || !autoBadges) {
        console.error('Error fetching auto badges:', error);
        return;
      }

      // Проверяем каждый бейдж
      for (const badge of autoBadges) {
        const shouldAward = await this.checkBadgeCondition(badge, stats);
        if (shouldAward) {
          await this.awardBadge(userId, badge.code, null, 'Automatically awarded');
        }
      }
    } catch (error) {
      console.error('Error in checkAndAwardAutoBadges:', error);
    }
  }

  // Проверить условие для получения бейджа
  private async checkBadgeCondition(badge: Badge, stats: any): Promise<boolean> {
    if (!badge.condition_type || badge.condition_value === null) {
      return false;
    }

    switch (badge.condition_type) {
      case 'reports_count':
        return stats.reportsCount >= badge.condition_value;
      
      case 'confirmations_count':
        return stats.confirmationsReceived >= badge.condition_value;
      
      case 'photos_count':
        return stats.photosUploaded >= badge.condition_value;
      
      case 'areas_count':
        return stats.uniqueAreas >= badge.condition_value;
      
      case 'consecutive_days':
        return stats.consecutiveDays >= badge.condition_value;
      
      case 'level_reached':
        return stats.currentLevel >= badge.condition_value;
      
      case 'first_responder':
        return stats.firstResponderCount >= badge.condition_value;
      
      case 'approved_suggestions':
        return stats.approvedSuggestions >= badge.condition_value;
      
      default:
        return false;
    }
  }

  // Получить статистику пользователя для проверки бейджей
  private async getUserStats(userId: string): Promise<any> {
    try {
      // Получаем количество репортов
      const { count: reportsCount } = await supabase
        .from('incidents')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Получаем количество подтверждений
      const { count: confirmationsCount } = await supabase
        .from('incident_confirmations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // Получаем количество фото (примерная логика)
      const { data: incidentsWithPhotos } = await supabase
        .from('incidents')
        .select('photos')
        .eq('user_id', userId);

      let photosCount = 0;
      incidentsWithPhotos?.forEach(incident => {
        if (incident.photos && Array.isArray(incident.photos)) {
          photosCount += incident.photos.length;
        }
      });

      // Получаем XP и уровень
      const { data: userXP } = await supabase
        .from('user_xp')
        .select('current_level')
        .eq('user_id', userId)
        .single();

      return {
        reportsCount: reportsCount || 0,
        confirmationsReceived: confirmationsCount || 0,
        photosUploaded: photosCount,
        uniqueAreas: 1, // TODO: Реализовать подсчет уникальных районов
        consecutiveDays: 1, // TODO: Реализовать подсчет последовательных дней
        currentLevel: userXP?.current_level || 1,
        firstResponderCount: 0, // TODO: Реализовать логику первого ответчика
        approvedSuggestions: 0 // TODO: Реализовать систему предложений
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        reportsCount: 0,
        confirmationsReceived: 0,
        photosUploaded: 0,
        uniqueAreas: 0,
        consecutiveDays: 0,
        currentLevel: 1,
        firstResponderCount: 0,
        approvedSuggestions: 0
      };
    }
  }

  // Получить локализованное название бейджа
  getBadgeName(badge: Badge, language: 'en' | 'es' | 'ru' = 'es'): string {
    switch (language) {
      case 'en':
        return badge.name_en;
      case 'ru':
        return badge.name_ru;
      case 'es':
      default:
        return badge.name_es;
    }
  }

  // Получить локализованное описание бейджа
  getBadgeDescription(badge: Badge, language: 'en' | 'es' | 'ru' = 'es'): string {
    switch (language) {
      case 'en':
        return badge.description_en || '';
      case 'ru':
        return badge.description_ru || '';
      case 'es':
      default:
        return badge.description_es || '';
    }
  }

  // Получить количество бейджей у пользователя
  async getUserBadgeCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('user_badges')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (error) {
        console.error('Error counting user badges:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('Error in getUserBadgeCount:', error);
      return 0;
    }
  }

  // Получить последние полученные бейджи пользователя
  async getRecentBadges(userId: string, limit: number = 3): Promise<UserBadge[]> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select(`
          *,
          badge:badge_id (*)
        `)
        .eq('user_id', userId)
        .order('awarded_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching recent badges:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getRecentBadges:', error);
      return [];
    }
  }

  // Получить информацию о бейдже по ID (для AdminPanel)
  async getBadgeInfo(badgeId: string): Promise<{ name: string; emoji: string; description: string; rarity: string } | null> {
    try {
      const { data: badge, error } = await supabase
        .from('badges')
        .select('*')
        .eq('id', badgeId)
        .single();

      if (error || !badge) {
        console.error('Badge not found:', badgeId, error);
        return null;
      }

      // Определяем редкость на основе условий
      let rarity = 'common';
      if (badge.code === 'radar_elite') {
        rarity = 'legendary';
      } else if (badge.condition_value && badge.condition_value >= 10) {
        rarity = 'epic';
      } else if (badge.condition_value && badge.condition_value >= 5) {
        rarity = 'rare';
      } else if (badge.condition_value && badge.condition_value >= 3) {
        rarity = 'uncommon';
      }

      return {
        name: badge.name_ru, // Используем русское название
        emoji: badge.emoji,
        description: badge.description_ru || badge.description_en || '',
        rarity
      };
    } catch (error) {
      console.error('Error fetching badge info:', error);
      return null;
    }
  }

  // Синхронная версия для обратной совместимости
  getBadgeInfoSync(badgeId: string): { name: string; emoji: string; description: string; rarity: string } | null {
    // Fallback для случаев, когда нужна синхронная версия
    const knownBadges: Record<string, { name: string; emoji: string; description: string; rarity: string }> = {
      'first_report': {
        name: 'Первый репорт',
        emoji: '📍',
        description: 'Создал первый отчет об инциденте',
        rarity: 'common'
      },
      'danger_hunter': {
        name: 'Охотник за опасностями',
        emoji: '🧨',
        description: 'Сообщил о 3 инцидентах',
        rarity: 'uncommon'
      },
      'urban_explorer': {
        name: 'Городской исследователь',
        emoji: '🗺️',
        description: 'Отчеты из 3+ разных районов',
        rarity: 'uncommon'
      },
      'community_voice': {
        name: 'Голос сообщества',
        emoji: '📢',
        description: 'Получил 10+ подтверждений',
        rarity: 'rare'
      },
      'visual_eye': {
        name: 'Зоркий глаз',
        emoji: '📷',
        description: 'Добавил 5+ фото/видео',
        rarity: 'uncommon'
      },
      'local_protector': {
        name: 'Местный защитник',
        emoji: '🛡️',
        description: 'Первый на месте происшествия',
        rarity: 'rare'
      },
      'consistent': {
        name: 'Постоянный',
        emoji: '🔄',
        description: 'Активен 7 дней подряд',
        rarity: 'uncommon'
      },
      'advisor': {
        name: 'Советник',
        emoji: '🧠',
        description: 'Предложение одобрено модератором',
        rarity: 'rare'
      },
      'radar_elite': {
        name: 'Радар Элита',
        emoji: '👑',
        description: 'Достиг уровня Командир',
        rarity: 'legendary'
      }
    };

    return knownBadges[badgeId] || null;
  }
} 