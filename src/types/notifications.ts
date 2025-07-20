export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  source_type: SourceType;
  source_id: string;
  actor_id: string;
  actor_name: string;
  actor_avatar?: string;
  message: string;
  is_read: boolean;
  created_at: string;
  metadata?: NotificationMetadata;
}

export type NotificationType = 
  | 'comment'
  | 'like'
  | 'confirm'
  | 'reject'
  | 'follow'
  | 'mention'
  | 'file_upload';

export type SourceType = 
  | 'social'
  | 'observation'
  | 'incident'
  | 'profile';

export interface NotificationMetadata {
  file_name?: string;
  file_size?: string;
  comment_id?: string;
  post_title?: string;
  observation_title?: string;
  incident_title?: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
  archived: number;
}

export interface NotificationFilter {
  type?: 'all' | 'unread' | 'archived';
  source_type?: SourceType;
  time_range?: 'week' | 'month' | 'all';
}

export interface NotificationAction {
  type: 'accept' | 'decline' | 'archive' | 'mark_read';
  notification_id: string;
}

export interface NotificationGroup {
  date: string;
  notifications: Notification[];
}

export interface NotificationContextValue {
  notifications: Notification[];
  stats: NotificationStats;
  filter: NotificationFilter;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  archiveNotification: (notificationId: string) => Promise<void>;
  archiveAll: () => Promise<void>;
  setFilter: (filter: NotificationFilter) => void;
  handleNotificationClick: (notification: Notification) => void;
}

// Локализация для уведомлений
export interface NotificationMessages {
  en: {
    [key in NotificationType]: (actorName: string, metadata?: NotificationMetadata) => string;
  };
  es: {
    [key in NotificationType]: (actorName: string, metadata?: NotificationMetadata) => string;
  };
}
