import { supabase } from '@/integrations/supabase/client';

export interface UserXP {
  id: string;
  user_id: string;
  total_xp: number;
  current_level: number;
  created_at: string;
  updated_at: string;
}

export interface XPTransaction {
  id: string;
  user_id: string;
  action_type: string;
  xp_change: number;
  reference_id?: string;
  description?: string;
  created_at: string;
}

export interface LevelInfo {
  level: number;
  name: string;
  emoji: string;
  minXP: number;
  maxXP: number;
}

export class XPService {
  private static instance: XPService;

  static getInstance(): XPService {
    if (!XPService.instance) {
      XPService.instance = new XPService();
    }
    return XPService.instance;
  }

  // Конфигурация уровней (расширенная система без ограничений)
  private levels: LevelInfo[] = [
    { level: 1, name: 'Observador', emoji: '🐣', minXP: 0, maxXP: 4 },
    { level: 2, name: 'Reportero', emoji: '👁️', minXP: 5, maxXP: 9 },
    { level: 3, name: 'Radar Ciudadano', emoji: '🧭', minXP: 10, maxXP: 19 },
    { level: 4, name: 'Vigilante', emoji: '🛡️', minXP: 20, maxXP: 39 },
    { level: 5, name: 'Patrullero', emoji: '👑', minXP: 40, maxXP: 69 },
    { level: 6, name: 'Comandante', emoji: '🔥', minXP: 70, maxXP: 119 },
    { level: 7, name: 'Ayudante', emoji: '🤝', minXP: 120, maxXP: 199 },
    { level: 8, name: 'Participante', emoji: '🎯', minXP: 200, maxXP: 319 },
    { level: 9, name: 'Constante', emoji: '🔄', minXP: 320, maxXP: 499 },
    { level: 10, name: 'Activo', emoji: '⚡', minXP: 500, maxXP: 749 },
    { level: 11, name: 'Conocedor', emoji: '🧠', minXP: 750, maxXP: 1099 },
    { level: 12, name: 'Hábil', emoji: '🎨', minXP: 1100, maxXP: 1599 },
    { level: 13, name: 'Avanzado', emoji: '🚀', minXP: 1600, maxXP: 2199 },
    { level: 14, name: 'Experimentado', emoji: '💎', minXP: 2200, maxXP: 2999 },
    { level: 15, name: 'Veterano', emoji: '🏆', minXP: 3000, maxXP: 3999 },
    { level: 16, name: 'Especialista', emoji: '⭐', minXP: 4000, maxXP: 5199 },
    { level: 17, name: 'Profesional', emoji: '🌟', minXP: 5200, maxXP: 6499 },
    { level: 18, name: 'Experto', emoji: '💫', minXP: 6500, maxXP: 7999 },
    { level: 19, name: 'Maestro', emoji: '🌠', minXP: 8000, maxXP: 9999 },
    { level: 20, name: 'Leyenda', emoji: '🌌', minXP: 10000, maxXP: 999999 }
  ];

  // Конфигурация XP за действия (реалистичные награды)
  private xpRewards = {
    report_created: 2,        // основная награда за отчет
    report_confirmed: 1,      // за подтверждение
    report_with_photo: 1,     // бонус за фото
    chat_message: 1,          // за активность в чате
    first_responder: 3,       // за быструю реакцию
    daily_login: 1,           // за ежедневный вход
    profile_updated: 1,       // за обновление профиля
    community_participation: 1 // за участие в сообществе
  };

  // Получить XP пользователя
  async getUserXP(userId: string): Promise<UserXP | null> {
    try {
      const { data, error } = await supabase
        .from('user_stats')
        .select('user_id, total_xp, level, created_at')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error fetching user XP:', error);
        return null;
      }

      // Если записи нет, создаем новую
      if (!data) {
        return await this.initializeUserXP(userId);
      }

      // Преобразуем данные из user_stats в формат UserXP
      return {
        id: data.user_id,
        user_id: data.user_id,
        total_xp: data.total_xp || 0,
        current_level: data.level || 1,
        created_at: data.created_at || new Date().toISOString(),
        updated_at: data.created_at || new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in getUserXP:', error);
      return null;
    }
  }

  // Инициализация XP для нового пользователя
  private async initializeUserXP(userId: string): Promise<UserXP | null> {
    try {
      const { data, error } = await supabase
        .from('user_stats')
        .insert({
          user_id: userId,
          total_xp: 0,
          level: 1,
          total_reports: 0,
          total_messages: 0,
          total_threads: 0
        })
        .select('user_id, total_xp, level, created_at')
        .single();

      if (error) {
        console.error('Error initializing user XP:', error);
        return null;
      }

      // Преобразуем данные из user_stats в формат UserXP
      return {
        id: data.user_id,
        user_id: data.user_id,
        total_xp: data.total_xp || 0,
        current_level: data.level || 1,
        created_at: data.created_at || new Date().toISOString(),
        updated_at: data.created_at || new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in initializeUserXP:', error);
      return null;
    }
  }

  // Добавить XP пользователю
  async addXP(
    userId: string, 
    actionType: keyof typeof this.xpRewards, 
    referenceId?: string,
    customAmount?: number
  ): Promise<boolean> {
    try {
      const xpAmount = customAmount || this.xpRewards[actionType] || 0;
      
      if (xpAmount === 0) {
        console.warn(`No XP reward defined for action: ${actionType}`);
        return false;
      }

      const { error } = await supabase.rpc('add_user_xp', {
        p_user_id: userId,
        p_xp_change: xpAmount,
        p_action_type: actionType,
        p_reference_id: referenceId,
        p_description: `${actionType} (+${xpAmount} XP)`
      });

      if (error) {
        console.error('Error adding XP:', error);
        return false;
      }

      console.log(`Added ${xpAmount} XP to user ${userId} for ${actionType}`);
      return true;
    } catch (error) {
      console.error('Error in addXP:', error);
      return false;
    }
  }

  // Вычесть XP (для штрафов)
  async subtractXP(
    userId: string, 
    amount: number, 
    reason: string,
    referenceId?: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase.rpc('add_user_xp', {
        p_user_id: userId,
        p_xp_change: -amount,
        p_action_type: 'penalty',
        p_reference_id: referenceId,
        p_description: `${reason} (-${amount} XP)`
      });

      if (error) {
        console.error('Error subtracting XP:', error);
        return false;
      }

      console.log(`Subtracted ${amount} XP from user ${userId} for ${reason}`);
      return true;
    } catch (error) {
      console.error('Error in subtractXP:', error);
      return false;
    }
  }

  // Получить информацию об уровне
  getLevelInfo(level: number): LevelInfo | null {
    return this.levels.find(l => l.level === level) || null;
  }

  // Получить информацию об уровне по XP
  getLevelByXP(xp: number): LevelInfo {
    for (let i = this.levels.length - 1; i >= 0; i--) {
      if (xp >= this.levels[i].minXP) {
        return this.levels[i];
      }
    }
    return this.levels[0]; // Минимальный уровень
  }

  // Получить прогресс до следующего уровня
  getProgressToNextLevel(currentXP: number, currentLevel: number): {
    currentLevelXP: number;
    nextLevelXP: number;
    progress: number;
    isMaxLevel: boolean;
  } {
    // Сначала определяем правильный уровень на основе XP
    const correctLevel = this.getLevelByXP(currentXP);
    const actualLevel = correctLevel.level;
    
    const currentLevelInfo = this.getLevelInfo(actualLevel);
    const nextLevelInfo = this.getLevelInfo(actualLevel + 1);

    if (!currentLevelInfo || !nextLevelInfo) {
      return {
        currentLevelXP: currentXP,
        nextLevelXP: currentXP,
        progress: 100,
        isMaxLevel: true
      };
    }

    // Исправленная логика расчета прогресса
    const currentLevelXP = currentXP - currentLevelInfo.minXP; // XP заработанный на текущем уровне
    const nextLevelXP = nextLevelInfo.minXP - currentLevelInfo.minXP; // XP нужный для следующего уровня
    const progress = Math.min(100, Math.max(0, (currentLevelXP / nextLevelXP) * 100));

    return {
      currentLevelXP: Math.max(0, currentLevelXP), // не может быть отрицательным
      nextLevelXP,
      progress,
      isMaxLevel: actualLevel >= this.levels.length
    };
  }

  // Получить историю транзакций XP
  async getXPTransactions(userId: string, limit: number = 10): Promise<XPTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('xp_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching XP transactions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getXPTransactions:', error);
      return [];
    }
  }

  // Получить топ пользователей по XP
  async getTopUsers(limit: number = 10): Promise<Array<UserXP & { profiles?: any }>> {
    try {
      const { data, error } = await supabase
        .from('user_xp')
        .select(`
          *,
          profiles:user_id (
            name,
            avatar_url
          )
        `)
        .order('total_xp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching top users:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getTopUsers:', error);
      return [];
    }
  }

  // Получить статистику пользователя
  async getUserStats(userId: string): Promise<{
    xp: UserXP | null;
    levelInfo: LevelInfo | null;
    progress: ReturnType<typeof this.getProgressToNextLevel>;
    recentTransactions: XPTransaction[];
  }> {
    const xp = await this.getUserXP(userId);
    // Используем правильный уровень на основе XP
    const correctLevel = xp ? this.getLevelByXP(xp.total_xp) : null;
    const levelInfo = correctLevel ? this.getLevelInfo(correctLevel.level) : null;
    const progress = xp ? this.getProgressToNextLevel(xp.total_xp, xp.current_level) : {
      currentLevelXP: 0,
      nextLevelXP: 0,
      progress: 0,
      isMaxLevel: false
    };
    const recentTransactions = await this.getXPTransactions(userId, 5);

    return {
      xp,
      levelInfo,
      progress,
      recentTransactions
    };
  }

  // Получить все уровни
  getAllLevels(): LevelInfo[] {
    return [...this.levels];
  }

  // Получить конфигурацию наград
  getXPRewards() {
    return { ...this.xpRewards };
  }

  // Принудительно пересчитать уровень пользователя
  async recalculateUserLevel(userId: string): Promise<boolean> {
    try {
      const userXP = await this.getUserXP(userId);
      if (!userXP) {
        console.error('User XP not found for recalculation');
        return false;
      }

      const correctLevel = this.getLevelByXP(userXP.total_xp);
      
      // Обновляем уровень в базе данных
      const { error } = await supabase
        .from('user_stats')
        .update({ level: correctLevel.level })
        .eq('user_id', userId);

      if (error) {
        console.error('Error updating user level:', error);
        return false;
      }

      // Также обновляем в user_xp если существует
      await supabase
        .from('user_xp')
        .update({ current_level: correctLevel.level })
        .eq('user_id', userId);

      console.log(`Updated user ${userId} level to ${correctLevel.level} (${correctLevel.name})`);
      return true;
    } catch (error) {
      console.error('Error in recalculateUserLevel:', error);
      return false;
    }
  }
} 