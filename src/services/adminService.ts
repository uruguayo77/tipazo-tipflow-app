import { supabase } from '@/integrations/supabase/client';

export interface AdminStatistics {
  totalUsers: number;
  admins: number;
  masterAdmins: number;
  premiumUsers: number;
  activeToday: number;
  totalIncidents: number;
  incidentsToday: number;
  communityMessages: number;
  updatedAt: string;
}

export interface UserAdminDetails {
  profile: {
    id: string;
    email: string;
    full_name: string | null;
    avatar_url: string | null;
    phone: string | null;
    created_at: string;
    updated_at: string;
    last_sign_in_at: string | null;
    is_blocked: boolean;
    blocked_until: string | null;
  };
  role: string;
  totalXP: number;
  currentLevel: number;
  badgesCount: number;
  incidentsCount: number;
  messagesCount: number;
  subscription: {
    id: string;
    plan_type: string;
    status: string;
    started_at: string;
    expires_at: string;
  } | null;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  role?: string;
  last_sign_in?: string;
  is_blocked?: boolean;
  blocked_until?: string | null;
  phone?: string | null;
  is_premium?: boolean;
  premium_until?: string | null;
  total_xp?: number;
  current_level?: number;
}

export class AdminService {
  private static instance: AdminService;

  static getInstance(): AdminService {
    if (!AdminService.instance) {
      AdminService.instance = new AdminService();
    }
    return AdminService.instance;
  }

  /**
   * Получить статистику для админ-панели
   */
  async getStatistics(): Promise<AdminStatistics> {
    try {
      console.log('🔍 Loading admin statistics from Supabase...');
      
      const { data, error } = await supabase
        .rpc('get_admin_statistics');

      if (error) {
        console.error('❌ Error loading statistics:', error);
        throw error;
      }

      console.log('✅ Statistics loaded:', data);
      return data as AdminStatistics;
    } catch (error) {
      console.error('💥 Critical error loading statistics:', error);
      
      // Fallback: загружаем статистику по частям
      return await this.getStatisticsFallback();
    }
  }

  /**
   * Fallback метод для получения статистики
   */
  private async getStatisticsFallback(): Promise<AdminStatistics> {
    console.log('🔄 Using fallback method for statistics...');
    
    try {
      // Параллельные запросы для оптимизации
      const [
        { count: totalUsers },
        { count: admins },
        { count: masterAdmins },
        { count: activeToday },
        { count: totalIncidents },
        { count: incidentsToday },
        { count: communityMessages }
      ] = await Promise.all([
        // Общие пользователи
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        
        // Администраторы
        supabase.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'admin'),
        
        // Мастер-администраторы
        supabase.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'master_admin'),
        
        // Активные за 24 часа
        supabase.from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('last_sign_in_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()),
        
        // Общие инциденты
        supabase.from('incidents').select('*', { count: 'exact', head: true }),
        
        // Инциденты за сегодня
        supabase.from('incidents')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', new Date().toISOString().split('T')[0]),
        
        // Сообщения сообщества
        supabase.from('community_messages').select('*', { count: 'exact', head: true })
      ]);

      // Премиум пользователи (пока симуляция)
      const premiumUsers = Math.floor((totalUsers || 0) * 0.3);

      return {
        totalUsers: totalUsers || 0,
        admins: admins || 0,
        masterAdmins: masterAdmins || 0,
        premiumUsers,
        activeToday: activeToday || 0,
        totalIncidents: totalIncidents || 0,
        incidentsToday: incidentsToday || 0,
        communityMessages: communityMessages || 0,
        updatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('💥 Fallback statistics failed:', error);
      
      // Минимальные значения в случае полного сбоя
      return {
        totalUsers: 0,
        admins: 0,
        masterAdmins: 0,
        premiumUsers: 0,
        activeToday: 0,
        totalIncidents: 0,
        incidentsToday: 0,
        communityMessages: 0,
        updatedAt: new Date().toISOString()
      };
    }
  }

  /**
   * Получить список всех пользователей с ролями и XP данными
   */
  async getUsers(): Promise<AdminUser[]> {
    try {
      console.log('🔍 Loading users with XP data from Supabase...');
      
      // Используем новую функцию для получения пользователей с XP
      const { data: usersWithXP, error: usersError } = await supabase
        .rpc('get_users_with_xp');

      if (usersError) {
        console.error('❌ Error loading users with XP:', usersError);
        // Fallback: загружаем без XP данных
        return await this.getUsersFallback();
      }

      const { data: subscriptions, error: subscriptionsError } = await supabase
        .from('user_subscriptions')
        .select('user_id, status, expires_at');

      if (subscriptionsError) {
        console.error('⚠️ Error loading subscriptions (non-critical):', subscriptionsError);
      }

      console.log('✅ Users with XP loaded:', usersWithXP?.length, 'users');

      // Объединяем данные с подписками
      const usersWithAllData = usersWithXP?.map(user => {
        const subscription = subscriptions?.find(s => s.user_id === user.id);
        
        const isPremium = subscription?.status === 'active' && 
                         subscription?.expires_at && 
                         new Date(subscription.expires_at) > new Date();
        
        return {
          ...user,
          is_premium: isPremium || false,
          premium_until: subscription?.expires_at || null,
          last_sign_in: user.last_sign_in_at
        };
      }) || [];

      return usersWithAllData;
    } catch (error) {
      console.error('💥 Critical error loading users:', error);
      throw error;
    }
  }

  /**
   * Fallback метод для получения пользователей без XP данных
   */
  private async getUsersFallback(): Promise<AdminUser[]> {
    console.log('🔄 Using fallback method for users...');
    
    try {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) {
        console.error('❌ Error loading profiles:', profilesError);
        throw profilesError;
      }

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) {
        console.error('❌ Error loading roles:', rolesError);
        throw rolesError;
      }

      const { data: subscriptions, error: subscriptionsError } = await supabase
        .from('user_subscriptions')
        .select('user_id, status, expires_at');

      if (subscriptionsError) {
        console.error('⚠️ Error loading subscriptions (non-critical):', subscriptionsError);
      }

      // Объединяем данные без XP
      const usersWithRoles = profiles?.map(profile => {
        const userRole = roles?.find(r => r.user_id === profile.id);
        const subscription = subscriptions?.find(s => s.user_id === profile.id);
        
        const isPremium = subscription?.status === 'active' && 
                         subscription?.expires_at && 
                         new Date(subscription.expires_at) > new Date();
        
        return {
          ...profile,
          role: userRole?.role || 'user',
          is_premium: isPremium || false,
          premium_until: subscription?.expires_at || null,
          last_sign_in: profile.last_sign_in_at
        };
      }) || [];

      return usersWithRoles;
    } catch (error) {
      console.error('💥 Fallback users loading failed:', error);
      throw error;
    }
  }

  /**
   * Получить детальную информацию о пользователе
   */
  async getUserDetails(userId: string): Promise<UserAdminDetails> {
    try {
      console.log('🔍 Loading user details for:', userId);
      
      const { data, error } = await supabase
        .rpc('get_user_admin_details', { target_user_id: userId });

      if (error) {
        console.error('❌ Error loading user details:', error);
        throw error;
      }

      console.log('✅ User details loaded:', data);
      return data as UserAdminDetails;
    } catch (error) {
      console.error('💥 Critical error loading user details:', error);
      throw error;
    }
  }

  /**
   * Заблокировать пользователя
   */
  async blockUser(userId: string, until?: string): Promise<void> {
    try {
      console.log('🚫 Blocking user:', userId, until ? `until ${until}` : 'permanently');
      
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_blocked: true,
          blocked_until: until || null 
        })
        .eq('id', userId);

      if (error) {
        console.error('❌ Error blocking user:', error);
        throw error;
      }

      console.log('✅ User blocked successfully');
    } catch (error) {
      console.error('💥 Critical error blocking user:', error);
      throw error;
    }
  }

  /**
   * Разблокировать пользователя
   */
  async unblockUser(userId: string): Promise<void> {
    try {
      console.log('✅ Unblocking user:', userId);
      
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_blocked: false,
          blocked_until: null 
        })
        .eq('id', userId);

      if (error) {
        console.error('❌ Error unblocking user:', error);
        throw error;
      }

      console.log('✅ User unblocked successfully');
    } catch (error) {
      console.error('💥 Critical error unblocking user:', error);
      throw error;
    }
  }

  /**
   * Удалить пользователя и все его данные
   */
  async deleteUser(userId: string): Promise<void> {
    try {
      console.log('🗑️ Deleting user and all data:', userId);
      
      // Удаляем все связанные данные пользователя
      await Promise.all([
        supabase.from('user_roles').delete().eq('user_id', userId),
        supabase.from('user_xp').delete().eq('user_id', userId),
        supabase.from('user_badges').delete().eq('user_id', userId),
        supabase.from('user_subscriptions').delete().eq('user_id', userId),
        supabase.from('xp_transactions').delete().eq('user_id', userId),
        supabase.from('report_confirmations').delete().eq('user_id', userId),
        supabase.from('incident_comments').delete().eq('user_id', userId),
        supabase.from('community_messages').delete().eq('user_id', userId),
        supabase.from('community_reports').delete().eq('user_id', userId),
        supabase.from('incidents').delete().eq('user_id', userId),
        supabase.from('wanted_persons').delete().eq('user_id', userId),
        supabase.from('notifications').delete().eq('user_id', userId)
      ]);

      // Удаляем профиль пользователя
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (error) {
        console.error('❌ Error deleting user profile:', error);
        throw error;
      }

      console.log('✅ User deleted successfully');
    } catch (error) {
      console.error('💥 Critical error deleting user:', error);
      throw error;
    }
  }

  /**
   * Назначить пользователя администратором
   */
  async addAdmin(email: string): Promise<void> {
    try {
      console.log('👑 Adding admin role to user:', email);
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email.trim())
        .single();

      if (profileError || !profile) {
        throw new Error('Пользователь с таким email не найден');
      }

      const { error } = await supabase
        .from('user_roles')
        .upsert({ user_id: profile.id, role: 'admin' });

      if (error) {
        console.error('❌ Error adding admin role:', error);
        throw error;
      }

      console.log('✅ Admin role added successfully');
    } catch (error) {
      console.error('💥 Critical error adding admin:', error);
      throw error;
    }
  }

  /**
   * Проверить права доступа текущего пользователя
   */
  async checkAdminAccess(): Promise<{ isAdmin: boolean; isMasterAdmin: boolean }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return { isAdmin: false, isMasterAdmin: false };
      }

      const { data: userRole } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      const isAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
      const isMasterAdmin = userRole?.role === 'master_admin';

      return { isAdmin, isMasterAdmin };
    } catch (error) {
      console.error('Error checking admin access:', error);
      return { isAdmin: false, isMasterAdmin: false };
    }
  }
} 