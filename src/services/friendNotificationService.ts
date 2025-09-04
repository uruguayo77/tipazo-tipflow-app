import { supabase } from '@/integrations/supabase/client';
import { pushNotificationService } from './pushNotificationService';
import { UnifiedNotificationService } from './unifiedNotificationService';

export interface FriendNotification {
  id: string;
  type: 'friend_request' | 'friend_accepted' | 'community_post';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data: any;
  read_at: string | null;
  created_at: string;
  actor_username?: string;
  actor_full_name?: string;
  actor_avatar_url?: string;
}

export interface FriendNotificationStats {
  total_friend_notifications: number;
  unread_friend_requests: number;
  unread_friend_activity: number;
  last_notification_at: string | null;
}

class FriendNotificationService {
  private realtimeChannel: any = null;

  /**
   * Получить уведомления друзей с фильтрацией
   */
  async getFriendNotifications(
    types: string[] = ['friend_request', 'friend_accepted', 'community_post'],
    limit: number = 20,
    offset: number = 0,
    unreadOnly: boolean = false
  ): Promise<FriendNotification[]> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_friend_notifications', {
        p_user_id: user.user.id,
        p_types: types,
        p_limit: limit,
        p_offset: offset,
        p_unread_only: unreadOnly
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching friend notifications:', error);
      throw error;
    }
  }

  /**
   * Получить статистику уведомлений друзей
   */
  async getFriendNotificationStats(): Promise<FriendNotificationStats> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_friend_notifications_stats', {
        p_user_id: user.user.id
      });

      if (error) throw error;
      return data?.[0] || {
        total_friend_notifications: 0,
        unread_friend_requests: 0,
        unread_friend_activity: 0,
        last_notification_at: null
      };
    } catch (error) {
      console.error('Error fetching friend notification stats:', error);
      throw error;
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
   * Отметить все уведомления друзей как прочитанные
   */
  async markAllFriendNotificationsAsRead(): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.user.id)
        .in('type', ['friend_request', 'friend_accepted', 'community_post'])
        .is('read_at', null);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking all friend notifications as read:', error);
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
   * Создать локальное уведомление о запросе дружбы
   */
  async createFriendRequestNotification(
    recipientId: string,
    senderName: string,
    senderAvatar?: string
  ): Promise<void> {
    try {
      // Получаем унифицированные тексты
      const unifiedTexts = UnifiedNotificationService.getFriendRequestNotification();
      
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: recipientId,
        type: 'friend_request',
        title: unifiedTexts.title,
        message: unifiedTexts.message,
        data: {
          sender_name: senderName,
          sender_avatar: senderAvatar,
          action_url: '/friends'
        },
        priority: UnifiedNotificationService.getPriorityByType('friendRequest')
      });
    } catch (error) {
      console.error('Error creating friend request notification:', error);
    }
  }

  /**
   * Создать локальное уведомление о принятии запроса дружбы
   */
  async createFriendAcceptedNotification(
    senderId: string,
    accepterName: string,
    accepterAvatar?: string
  ): Promise<void> {
    try {
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: senderId,
        type: 'friend_accepted',
        title: 'Solicitud aceptada',
        message: `${accepterName} aceptó tu solicitud de amistad`,
        data: {
          accepter_name: accepterName,
          accepter_avatar: accepterAvatar,
          action_url: '/friends'
        },
        priority: 'medium'
      });
    } catch (error) {
      console.error('Error creating friend accepted notification:', error);
    }
  }

  /**
   * Уведомить друзей о новом посте
   */
  async notifyFriendsAboutPost(
    postId: string,
    postTitle: string,
    authorName: string,
    authorAvatar?: string
  ): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Используем функцию базы данных для отправки уведомлений всем друзьям
      const { error } = await supabase.rpc('send_friend_activity_notifications', {
        p_user_id: user.user.id,
        p_activity_type: 'friend_post',
        p_title: 'Nuevo post de amigo',
        p_message: `${authorName} publicó algo nuevo en la comunidad`,
        p_data: {
          post_id: postId,
          post_title: postTitle,
          author_name: authorName,
          author_avatar: authorAvatar
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error('Error notifying friends about post:', error);
    }
  }

  /**
   * Подписаться на real-time уведомления друзей
   */
  subscribeToFriendNotifications(
    userId: string,
    onNotification: (notification: FriendNotification) => void,
    onError?: (error: any) => void
  ): void {
    try {
      // Отписываемся от предыдущего канала
      this.unsubscribeFromFriendNotifications();

      // Создаем новый канал для уведомлений друзей
      this.realtimeChannel = supabase
        .channel(`friend-notifications-${userId}`)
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
            
            // Фильтруем только уведомления друзей
            if (['friend_request', 'friend_accepted', 'community_post'].includes(notification.type)) {
              onNotification({
                id: notification.id,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                priority: notification.priority,
                data: notification.data,
                read_at: notification.read_at,
                created_at: notification.created_at
              });
            }
          }
        )
        .subscribe((status) => {
          console.log('Friend notifications subscription status:', status);
          if (status === 'SUBSCRIPTION_ERROR' && onError) {
            onError(new Error('Failed to subscribe to friend notifications'));
          }
        });
    } catch (error) {
      console.error('Error subscribing to friend notifications:', error);
      if (onError) onError(error);
    }
  }

  /**
   * Отписаться от real-time уведомлений друзей
   */
  unsubscribeFromFriendNotifications(): void {
    if (this.realtimeChannel) {
      supabase.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }

  /**
   * Получить количество непрочитанных уведомлений друзей
   */
  async getUnreadFriendNotificationsCount(): Promise<number> {
    try {
      const stats = await this.getFriendNotificationStats();
      return stats.unread_friend_requests + stats.unread_friend_activity;
    } catch (error) {
      console.error('Error getting unread friend notifications count:', error);
      return 0;
    }
  }

  /**
   * Проверить новые уведомления (для периодического обновления)
   */
  async checkForNewNotifications(lastCheckTime?: string): Promise<FriendNotification[]> {
    try {
      let query = supabase
        .from('notifications')
        .select(`
          id,
          type,
          title,
          message,
          priority,
          data,
          read_at,
          created_at
        `)
        .in('type', ['friend_request', 'friend_accepted', 'community_post'])
        .order('created_at', { ascending: false })
        .limit(10);

      if (lastCheckTime) {
        query = query.gt('created_at', lastCheckTime);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error checking for new notifications:', error);
      return [];
    }
  }
}

// Создаем singleton instance
export const friendNotificationService = new FriendNotificationService(); 