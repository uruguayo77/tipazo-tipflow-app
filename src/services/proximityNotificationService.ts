import { supabase } from '@/integrations/supabase/client';

export interface ProximityNotification {
  id: string;
  type: 'incident_nearby' | 'friend_nearby' | 'area_activity';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data: any;
  read_at: string | null;
  created_at: string;
  distance_meters: number;
  incident_severity?: string;
  friend_name?: string;
}

export interface ProximityNotificationStats {
  total_proximity_notifications: number;
  unread_incident_nearby: number;
  unread_friends_nearby: number;
  unread_area_activity: number;
  last_notification_at: string | null;
}

class ProximityNotificationService {
  private realtimeChannel: any = null;
  private locationWatchId: number | null = null;

  /**
   * Получить уведомления о близости с фильтрацией
   */
  async getProximityNotifications(
    types: string[] = ['incident_nearby', 'friend_nearby', 'area_activity'],
    limit: number = 20,
    offset: number = 0,
    unreadOnly: boolean = false
  ): Promise<ProximityNotification[]> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_proximity_notifications', {
        p_user_id: user.user.id,
        p_types: types,
        p_limit: limit,
        p_offset: offset,
        p_unread_only: unreadOnly
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching proximity notifications:', error);
      throw error;
    }
  }

  /**
   * Получить статистику уведомлений о близости
   */
  async getProximityNotificationStats(): Promise<ProximityNotificationStats> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase.rpc('get_proximity_notifications_stats', {
        p_user_id: user.user.id
      });

      if (error) throw error;
      return data?.[0] || {
        total_proximity_notifications: 0,
        unread_incident_nearby: 0,
        unread_friends_nearby: 0,
        unread_area_activity: 0,
        last_notification_at: null
      };
    } catch (error) {
      console.error('Error fetching proximity notification stats:', error);
      throw error;
    }
  }

  /**
   * Обновить локацию пользователя
   */
  async updateUserLocation(latitude: number, longitude: number): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { error } = await supabase.rpc('update_user_location', {
        p_user_id: user.user.id,
        p_latitude: latitude,
        p_longitude: longitude
      });

      if (error) throw error;
    } catch (error) {
      console.error('Error updating user location:', error);
      throw error;
    }
  }

  /**
   * Начать отслеживание локации для proximity уведомлений
   */
  startLocationTracking(
    onLocationUpdate?: (lat: number, lng: number) => void,
    onError?: (error: any) => void
  ): void {
    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser');
      return;
    }

    // Останавливаем предыдущее отслеживание
    this.stopLocationTracking();

    const options = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 300000 // 5 минут
    };

    this.locationWatchId = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          // Обновляем локацию в базе данных
          await this.updateUserLocation(latitude, longitude);
          
          // Вызываем callback если есть
          if (onLocationUpdate) {
            onLocationUpdate(latitude, longitude);
          }
          
          console.log('Location updated:', { latitude, longitude });
        } catch (error) {
          console.error('Error updating location:', error);
          if (onError) onError(error);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        if (onError) onError(error);
      },
      options
    );
  }

  /**
   * Остановить отслеживание локации
   */
  stopLocationTracking(): void {
    if (this.locationWatchId !== null) {
      navigator.geolocation.clearWatch(this.locationWatchId);
      this.locationWatchId = null;
    }
  }

  /**
   * Получить текущую локацию пользователя один раз
   */
  async getCurrentLocation(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 600000 // 10 минут
        }
      );
    });
  }

  /**
   * Рассчитать расстояние между двумя точками
   */
  calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Радиус Земли в метрах
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Подписаться на real-time уведомления о близости
   */
  subscribeToProximityNotifications(
    userId: string,
    onNotification: (notification: ProximityNotification) => void,
    onError?: (error: any) => void
  ): void {
    try {
      // Отписываемся от предыдущего канала
      this.unsubscribeFromProximityNotifications();

      // Создаем новый канал для уведомлений о близости
      this.realtimeChannel = supabase
        .channel(`proximity-notifications-${userId}`)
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
            
            // Фильтруем только уведомления о близости
            if (['incident_nearby', 'friend_nearby', 'area_activity'].includes(notification.type)) {
              onNotification({
                id: notification.id,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                priority: notification.priority,
                data: notification.data,
                read_at: notification.read_at,
                created_at: notification.created_at,
                distance_meters: notification.data?.distance_meters || 0,
                incident_severity: notification.data?.incident_severity,
                friend_name: notification.data?.friend_full_name || notification.data?.friend_username
              });
            }
          }
        )
        .subscribe((status) => {
          console.log('Proximity notifications subscription status:', status);
          if (status === 'SUBSCRIPTION_ERROR' && onError) {
            onError(new Error('Failed to subscribe to proximity notifications'));
          }
        });
    } catch (error) {
      console.error('Error subscribing to proximity notifications:', error);
      if (onError) onError(error);
    }
  }

  /**
   * Отписаться от real-time уведомлений о близости
   */
  unsubscribeFromProximityNotifications(): void {
    if (this.realtimeChannel) {
      supabase.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }

  /**
   * Получить количество непрочитанных уведомлений о близости
   */
  async getUnreadProximityNotificationsCount(): Promise<number> {
    try {
      const stats = await this.getProximityNotificationStats();
      return stats.unread_incident_nearby + stats.unread_friends_nearby + stats.unread_area_activity;
    } catch (error) {
      console.error('Error getting unread proximity notifications count:', error);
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
   * Отметить все уведомления о близости как прочитанные
   */
  async markAllProximityNotificationsAsRead(): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', user.user.id)
        .in('type', ['incident_nearby', 'friend_nearby', 'area_activity'])
        .is('read_at', null);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking all proximity notifications as read:', error);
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
   * Инициализировать proximity сервис
   */
  async initialize(options?: {
    enableLocationTracking?: boolean;
    enableRealtimeNotifications?: boolean;
    onLocationUpdate?: (lat: number, lng: number) => void;
    onNotification?: (notification: ProximityNotification) => void;
    onError?: (error: any) => void;
  }): Promise<void> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Включаем отслеживание локации если запрошено
      if (options?.enableLocationTracking) {
        this.startLocationTracking(options.onLocationUpdate, options.onError);
      }

      // Включаем real-time уведомления если запрошено
      if (options?.enableRealtimeNotifications && options?.onNotification) {
        this.subscribeToProximityNotifications(
          user.user.id,
          options.onNotification,
          options.onError
        );
      }

      console.log('Proximity notification service initialized');
    } catch (error) {
      console.error('Error initializing proximity notification service:', error);
      if (options?.onError) options.onError(error);
    }
  }

  /**
   * Очистить все ресурсы сервиса
   */
  cleanup(): void {
    this.stopLocationTracking();
    this.unsubscribeFromProximityNotifications();
  }
}

// Создаем singleton instance
export const proximityNotificationService = new ProximityNotificationService(); 