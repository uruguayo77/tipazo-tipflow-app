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

// Smart Notification для системы уведомлений RADAR
export interface SmartNotification {
  id: string;
  type: 'zone_entry' | 'incident_nearby' | 'time_risk' | 'weather_risk' | 'crowd_density' | 'ai_prediction' | 'traffic_alert' | 'friend_request' | 'community' | 'emergency';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | 'success';
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  timestamp: Date;
  actionRequired?: boolean;
  suggestedActions?: string[];
  aiConfidence?: number;
  trafficData?: {
    congestionLevel: string;
    estimatedDelay: number;
    distance: number;
    alternativeRoute?: boolean;
  };
}

// User Location для системы уведомлений
export interface UserLocation {
  lat: number;
  lng: number;
  timestamp?: number;
  accuracy?: number;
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
