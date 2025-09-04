import { supabase } from '@/integrations/supabase/client';

export interface AdminNotification {
  id: string;
  type: 'admin_action' | 'system_alert' | 'wanted_person_spotted';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data: any;
  read_at: string | null;
  created_at: string;
  action_type: string;
  target_name: string;
  moderator_name: string;
}

export interface AdminNotificationStats {
  total_admin_notifications: number;
  unread_admin_actions: number;
  unread_system_alerts: number;
  unread_wanted_alerts: number;
  last_notification_at: string | null;
}

export interface MassNotificationFilters {
  roles?: string[];
  location_radius?: number;
  center_lat?: number;
  center_lng?: number;
}

class AdminNotificationService {
  private realtimeChannel: any = null;

  /**
   * Получить админские уведомления с фильтрацией
   */
  async getAdminNotifications(
    types: string[] = ['admin_action', 'system_alert', 'wanted_person_spotted'],
    limit: number = 20,
    offset: number = 0,
    unreadOnly: boolean = false
  ): Promise<AdminNotification[]> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_admin_notifications', {
        p_user_id: user.user.id,
        p_types: types,
        p_limit: limit,
        p_offset: offset,
        p_unread_only: unreadOnly
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching admin notifications:', error);
      throw error;
    }
  }

  /**
   * Получить статистику админских уведомлений
   */
  async getAdminNotificationStats(): Promise<AdminNotificationStats> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_admin_notifications_stats', {
        p_user_id: user.user.id
      });

      if (error) throw error;
      return data?.[0] || {
        total_admin_notifications: 0,
        unread_admin_actions: 0,
        unread_system_alerts: 0,
        unread_wanted_alerts: 0,
        last_notification_at: null
      };
    } catch (error) {
      console.error('Error fetching admin notification stats:', error);
      throw error;
    }
  }

  /**
   * Создать системное уведомление
   */
  async createSystemNotification(
    eventType: string,
    title: string,
    message: string,
    priority: string = 'medium',
    data: any = {},
    targetRoles: string[] = ['admin', 'master_admin']
  ): Promise<number> {
    try {
      const { data: result, error } = await supabase.rpc('create_system_event_notification', {
        p_event_type: eventType,
        p_title: title,
        p_message: message,
        p_priority: priority,
        p_data: data,
        p_target_roles: targetRoles
      });

      if (error) throw error;
      return result || 0;
    } catch (error) {
      console.error('Error creating system notification:', error);
      throw error;
    }
  }

  /**
   * Отправить массовое уведомление
   */
  async sendMassNotification(
    title: string,
    message: string,
    priority: string = 'medium',
    data: any = {},
    filters: MassNotificationFilters = {}
  ): Promise<number> {
    try {
      const { data: result, error } = await supabase.rpc('create_mass_notification', {
        p_title: title,
        p_message: message,
        p_priority: priority,
        p_data: data,
        p_user_filters: filters
      });

      if (error) throw error;
      return result || 0;
    } catch (error) {
      console.error('Error sending mass notification:', error);
      throw error;
    }
  }

  /**
   * Отправить экстренное уведомление
   */
  async sendEmergencyNotification(
    title: string,
    message: string,
    centerLat?: number,
    centerLng?: number,
    radiusMeters: number = 10000
  ): Promise<number> {
    try {
      const { data: result, error } = await supabase.rpc('send_emergency_notification', {
        p_title: title,
        p_message: message,
        p_center_lat: centerLat,
        p_center_lng: centerLng,
        p_radius_meters: radiusMeters
      });

      if (error) throw error;
      return result || 0;
    } catch (error) {
      console.error('Error sending emergency notification:', error);
      throw error;
    }
  }

  /**
   * Проверить роль пользователя для админских функций
   */
  async checkUserRole(): Promise<string | null> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return null;

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.user.id)
        .single();

      if (error) return null;
      return data?.role || null;
    } catch (error) {
      console.error('Error checking user role:', error);
      return null;
    }
  }

  /**
   * Получить список всех ролей пользователей для массовых уведомлений
   */
  async getAvailableRoles(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role');

      if (error) throw error;
      
      // Получаем уникальные роли
      const uniqueRoles = [...new Set(data?.map(item => item.role) || [])];
      return uniqueRoles;
    } catch (error) {
      console.error('Error fetching available roles:', error);
      return [];
    }
  }

  /**
   * Получить статистику пользователей по ролям
   */
  async getUserStatsByRole(): Promise<{ role: string; count: number }[]> {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .order('role');

      if (error) throw error;

      // Подсчитываем количество пользователей по ролям
      const roleCounts = (data || []).reduce((acc, item) => {
        acc[item.role] = (acc[item.role] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return Object.entries(roleCounts).map(([role, count]) => ({
        role,
        count: count as number
      }));
    } catch (error) {
      console.error('Error fetching user stats by role:', error);
      return [];
    }
  }

  /**
   * Подписаться на real-time админские уведомления
   */
  subscribeToAdminNotifications(
    userId: string,
    onNotification: (notification: AdminNotification) => void,
    onError?: (error: any) => void
  ): void {
    try {
      // Отписываемся от предыдущего канала
      this.unsubscribeFromAdminNotifications();

      // Создаем новый канал для админских уведомлений
      this.realtimeChannel = supabase
        .channel(`admin-notifications-${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const notification = payload.new as any;
            
            // Фильтруем только админские уведомления
            if (['admin_action', 'system_alert', 'wanted_person_spotted'].includes(notification.type)) {
              onNotification({
                id: notification.id,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                priority: notification.priority,
                data: notification.data,
                read_at: notification.read_at,
                created_at: notification.created_at,
                action_type: notification.data?.action_type || notification.data?.event_type || '',
                target_name: notification.data?.wanted_person_name || 
                           notification.data?.incident_title || 
                           notification.data?.post_title || 
                           notification.data?.new_user_username || '',
                moderator_name: notification.data?.moderator_full_name || 
                              notification.data?.moderator_username || 
                              notification.data?.creator_full_name || 
                              notification.data?.creator_username || ''
              });
            }
          }
        )
        .subscribe((status) => {
          console.log('Admin notifications subscription status:', status);
          if (status === 'SUBSCRIBED') {
            console.log('Successfully subscribed to admin notifications');
          } else if (onError) {
            onError(new Error('Failed to subscribe to admin notifications'));
          }
        });
    } catch (error) {
      console.error('Error subscribing to admin notifications:', error);
      if (onError) onError(error);
    }
  }

  /**
   * Отписаться от real-time админских уведомлений
   */
  unsubscribeFromAdminNotifications(): void {
    if (this.realtimeChannel) {
      supabase.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }

  /**
   * Получить количество непрочитанных админских уведомлений
   */
  async getUnreadAdminNotificationsCount(): Promise<number> {
    try {
      const stats = await this.getAdminNotificationStats();
      return stats.unread_admin_actions + stats.unread_system_alerts + stats.unread_wanted_alerts;
    } catch (error) {
      console.error('Error getting unread admin notifications count:', error);
      return 0;
    }
  }

  /**
   * Отметить уведомление как прочитанное
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Отметить все админские уведомления как прочитанные
   */
  async markAllAdminNotificationsAsRead(): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.user.id)
        .in('type', ['admin_action', 'system_alert', 'wanted_person_spotted'])
        .is('read_at', null);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking all admin notifications as read:', error);
      throw error;
    }
  }

  /**
   * Архивировать уведомление
   */
  async archiveNotification(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ archived_at: new Date().toISOString() })
        .eq('id', notificationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error archiving notification:', error);
      throw error;
    }
  }

  /**
   * Удалить уведомление
   */
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Получить лог системных событий для админов
   */
  async getSystemEventLog(
    limit: number = 50,
    offset: number = 0
  ): Promise<AdminNotification[]> {
    try {
      return await this.getAdminNotifications(
        ['system_alert'],
        limit,
        offset,
        false
      );
    } catch (error) {
      console.error('Error fetching system event log:', error);
      throw error;
    }
  }

  /**
   * Получить лог модерации для админов
   */
  async getModerationLog(
    limit: number = 50,
    offset: number = 0
  ): Promise<AdminNotification[]> {
    try {
      return await this.getAdminNotifications(
        ['admin_action'],
        limit,
        offset,
        false
      );
    } catch (error) {
      console.error('Error fetching moderation log:', error);
      throw error;
    }
  }

  /**
   * Инициализировать админский сервис уведомлений
   */
  async initialize(options?: {
    enableRealtimeNotifications?: boolean;
    onNotification?: (notification: AdminNotification) => void;
    onError?: (error: any) => void;
  }): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Проверяем роль пользователя
      const userRole = await this.checkUserRole();
      if (!userRole || !['admin', 'master_admin', 'moderator'].includes(userRole)) {
        console.warn('User does not have admin role');
        return;
      }

      // Включаем real-time уведомления если запрошено
      if (options?.enableRealtimeNotifications && options?.onNotification) {
        this.subscribeToAdminNotifications(
          user.user.id,
          options.onNotification,
          options.onError
        );
      }

      console.log('Admin notification service initialized for role:', userRole);
    } catch (error) {
      console.error('Error initializing admin notification service:', error);
      if (options?.onError) options.onError(error);
    }
  }

  /**
   * Очистить все ресурсы сервиса
   */
  cleanup(): void {
    this.unsubscribeFromAdminNotifications();
  }
}

// Создаем singleton instance
export const adminNotificationService = new AdminNotificationService(); 