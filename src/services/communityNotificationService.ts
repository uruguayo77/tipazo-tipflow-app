import { supabase } from '@/integrations/supabase/client';
import { PushNotificationService } from './pushNotificationService';

const pushNotificationService = new PushNotificationService();

export interface CommunityNotification {
  id: string;
  type: 'community_post' | 'community_comment' | 'community_like' | 'system_alert';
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

export interface CommunityNotificationStats {
  total_community_notifications: number;
  unread_comments: number;
  unread_likes: number;
  unread_announcements: number;
  last_notification_at: string | null;
}

class CommunityNotificationService {
  private realtimeChannel: any = null;

  /**
   * Получить уведомления сообщества с фильтрацией
   */
  async getCommunityNotifications(
    types: string[] = ['community_post', 'community_comment', 'community_like', 'system_alert'],
    limit: number = 20,
    offset: number = 0,
    unreadOnly: boolean = false
  ): Promise<CommunityNotification[]> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_community_notifications', {
        p_user_id: user.user.id,
        p_types: types,
        p_limit: limit,
        p_offset: offset,
        p_unread_only: unreadOnly
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching community notifications:', error);
      throw error;
    }
  }

  /**
   * Получить статистику уведомлений сообщества
   */
  async getCommunityNotificationStats(): Promise<CommunityNotificationStats> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_community_notifications_stats', {
        p_user_id: user.user.id
      });

      if (error) throw error;
      return data?.[0] || {
        total_community_notifications: 0,
        unread_comments: 0,
        unread_likes: 0,
        unread_announcements: 0,
        last_notification_at: null
      };
    } catch (error) {
      console.error('Error fetching community notification stats:', error);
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
   * Отметить все уведомления сообщества как прочитанные
   */
  async markAllCommunityNotificationsAsRead(): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.user.id)
        .in('type', ['community_post', 'community_comment', 'community_like', 'system_alert'])
        .is('read_at', null);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking all community notifications as read:', error);
      throw error;
    }
  }

  /**
   * Создать уведомление о комментарии к посту
   */
  async createPostCommentNotification(
    postAuthorId: string,
    commenterName: string,
    postTitle: string,
    commentContent: string,
    postId: string,
    commentId: string,
    commenterAvatar?: string
  ): Promise<void> {
    try {
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: postAuthorId,
        type: 'community_comment',
        title: 'Nuevo comentario',
        message: `${commenterName} comentó en tu publicación`,
        data: {
          post_id: postId,
          comment_id: commentId,
          commenter_name: commenterName,
          commenter_avatar: commenterAvatar,
          post_title: postTitle,
          comment_content: commentContent.substring(0, 100),
          action_url: `/community?post=${postId}`
        },
        priority: 'medium'
      });
    } catch (error) {
      console.error('Error creating post comment notification:', error);
    }
  }

  /**
   * Создать уведомление о лайке поста
   */
  async createPostLikeNotification(
    postAuthorId: string,
    likerName: string,
    postTitle: string,
    postId: string,
    likerAvatar?: string
  ): Promise<void> {
    try {
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: postAuthorId,
        type: 'community_like',
        title: 'Le gustó tu publicación',
        message: `A ${likerName} le gustó tu publicación`,
        data: {
          post_id: postId,
          liker_name: likerName,
          liker_avatar: likerAvatar,
          post_title: postTitle,
          action_url: `/community?post=${postId}`
        },
        priority: 'low'
      });
    } catch (error) {
      console.error('Error creating post like notification:', error);
    }
  }

  /**
   * Создать системное объявление для всех пользователей
   */
  async createAdminAnnouncement(
    title: string,
    message: string,
    priority: 'low' | 'medium' | 'high' | 'urgent' = 'high',
    data: any = {}
  ): Promise<number> {
    try {
      const { data: result, error } = await supabase.rpc('create_admin_announcement_notification', {
        p_title: title,
        p_message: message,
        p_priority: priority,
        p_data: data
      });

      if (error) throw error;
      return result || 0;
    } catch (error) {
      console.error('Error creating admin announcement:', error);
      throw error;
    }
  }

  /**
   * Создать уведомление о комментарии к отчету
   */
  async createReportCommentNotification(
    reportAuthorId: string,
    commenterName: string,
    reportDescription: string,
    commentContent: string,
    reportId: string,
    commentId: string,
    commenterAvatar?: string
  ): Promise<void> {
    try {
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: reportAuthorId,
        type: 'community_comment',
        title: 'Comentario en tu reporte',
        message: `${commenterName} comentó en tu reporte`,
        data: {
          report_id: reportId,
          comment_id: commentId,
          commenter_name: commenterName,
          commenter_avatar: commenterAvatar,
          report_description: reportDescription.substring(0, 50),
          comment_content: commentContent.substring(0, 100),
          action_url: `/community?report=${reportId}`
        },
        priority: 'medium'
      });
    } catch (error) {
      console.error('Error creating report comment notification:', error);
    }
  }

  /**
   * Создать уведомление о подтверждении отчета
   */
  async createReportConfirmationNotification(
    reportAuthorId: string,
    confirmerName: string,
    reportDescription: string,
    reportId: string,
    confirmerAvatar?: string
  ): Promise<void> {
    try {
      // Отправляем push уведомление
      await pushNotificationService.sendPushNotification({
        user_id: reportAuthorId,
        type: 'community_comment',
        title: 'Reporte confirmado',
        message: `${confirmerName} confirmó tu reporte`,
        data: {
          report_id: reportId,
          confirmer_name: confirmerName,
          confirmer_avatar: confirmerAvatar,
          report_description: reportDescription.substring(0, 50),
          action_url: `/community?report=${reportId}`
        },
        priority: 'medium'
      });
    } catch (error) {
      console.error('Error creating report confirmation notification:', error);
    }
  }

  /**
   * Подписаться на real-time уведомления сообщества
   */
  subscribeToCommunityNotifications(
    userId: string,
    onNotification: (notification: CommunityNotification) => void,
    onError?: (error: any) => void
  ): void {
    try {
      // Отписываемся от предыдущего канала
      this.unsubscribeFromCommunityNotifications();

      // Создаем новый канал для уведомлений сообщества
      this.realtimeChannel = supabase
        .channel(`community-notifications-${userId}`)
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
            
            // Фильтруем только уведомления сообщества
            if (['community_post', 'community_comment', 'community_like', 'system_alert'].includes(notification.type)) {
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
          console.log('Community notifications subscription status:', status);
          if (status === 'SUBSCRIPTION_ERROR' && onError) {
            onError(new Error('Failed to subscribe to community notifications'));
          }
        });
    } catch (error) {
      console.error('Error subscribing to community notifications:', error);
      if (onError) onError(error);
    }
  }

  /**
   * Отписаться от real-time уведомлений сообщества
   */
  unsubscribeFromCommunityNotifications(): void {
    if (this.realtimeChannel) {
      supabase.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }

  /**
   * Получить количество непрочитанных уведомлений сообщества
   */
  async getUnreadCommunityNotificationsCount(): Promise<number> {
    try {
      const stats = await this.getCommunityNotificationStats();
      return stats.unread_comments + stats.unread_likes + stats.unread_announcements;
    } catch (error) {
      console.error('Error getting unread community notifications count:', error);
      return 0;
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
   * Проверить новые уведомления сообщества (для периодического обновления)
   */
  async checkForNewNotifications(lastCheckTime?: string): Promise<CommunityNotification[]> {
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
        .in('type', ['community_post', 'community_comment', 'community_like', 'system_alert'])
        .order('created_at', { ascending: false })
        .limit(10);

      if (lastCheckTime) {
        query = query.gt('created_at', lastCheckTime);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error checking for new community notifications:', error);
      return [];
    }
  }
}

// Создаем singleton instance
export const communityNotificationService = new CommunityNotificationService(); 