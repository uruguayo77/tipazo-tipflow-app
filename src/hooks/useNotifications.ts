import { useState, useEffect, useRef } from 'react';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { realtimeService } from '@/services/realtimeService';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface NotificationStats {
  total: number;
  unread: number;
  archived: number;
}

export const useNotifications = () => {
  const [stats, setStats] = useState<NotificationStats>({
    total: 0,
    unread: 0,
    archived: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const channelRef = useRef<RealtimeChannel | null>(null);

  const fetchNotificationStats = async () => {
    if (!user) {
      setStats({ total: 0, unread: 0, archived: 0 });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Получаем статистику уведомлений напрямую из таблицы
      const { data, error: statsError } = await supabase
        .from('notifications')
        .select('id, is_read, created_at')
        .eq('user_id', user.id);

      if (statsError) {
        console.error('Error fetching notification stats:', statsError);
        setError(statsError.message);
        return;
      }

      if (data) {
        const total = data.length;
        const unread = data.filter(n => !n.is_read).length;
        const archived = 0; // Пока не используем архивирование
        
        setStats({
          total,
          unread,
          archived
        });
      } else {
        setStats({ total: 0, unread: 0, archived: 0 });
      }
    } catch (err) {
      console.error('Error in fetchNotificationStats:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setStats({ total: 0, unread: 0, archived: 0 });
    } finally {
      setLoading(false);
    }
  };

  // Функция для пометки уведомления как прочитанного
  const markAsRead = async (notificationId: string) => {
    if (!user) return false;

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error marking notification as read:', error);
        return false;
      }

      // Обновляем статистику после изменения
      await fetchNotificationStats();
      return data;
    } catch (err) {
      console.error('Error in markAsRead:', err);
      return false;
    }
  };

  // Функция для пометки всех уведомлений как прочитанных
  const markAllAsRead = async () => {
    if (!user) return 0;

    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) {
        console.error('Error marking all notifications as read:', error);
        return 0;
      }

      // Обновляем статистику после изменения
      await fetchNotificationStats();
      return data || 0;
    } catch (err) {
      console.error('Error in markAllAsRead:', err);
      return 0;
    }
  };

  // Функция для архивирования уведомления
  const archiveNotification = async (notificationId: string) => {
    if (!user) return false;

    try {
      // Временно архивирование отключено - удаляем уведомление
      const { data, error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error archiving notification:', error);
        return false;
      }

      // Обновляем статистику после изменения
      await fetchNotificationStats();
      return data;
    } catch (err) {
      console.error('Error in archiveNotification:', err);
      return false;
    }
  };

  // Подписка на изменения уведомлений в реальном времени
  useEffect(() => {
    if (!user) return;

    fetchNotificationStats();

    // Подписываемся на изменения в таблице notifications
    const channelName = `notifications-changes-${user.id}`;
    const channel = realtimeService.getChannel(channelName);
    
    // Если канал не создался (возможно, уже создается), пропускаем
    if (!channel) {
      console.log('[useNotifications] Channel not ready, skipping setup');
      return;
    }
    
    const configuredChannel = channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          // Обновляем статистику при любых изменениях
          fetchNotificationStats();
        }
      );
      
    const subscribedChannel = configuredChannel.subscribe();

    if (!channelRef.current) {
      channelRef.current = subscribedChannel;
    }

    return () => {
      realtimeService.dropChannel(`notifications-changes-${user.id}`);
      channelRef.current = null;
    };
  }, [user]);

  return {
    stats,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    refreshStats: fetchNotificationStats
  };
}; 