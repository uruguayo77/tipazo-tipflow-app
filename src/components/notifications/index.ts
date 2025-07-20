// HeroUI Alert компоненты и системы уведомлений
export { default as HeroUINotificationAlert } from './HeroUINotificationAlert';
export type { NotificationAlertProps } from './HeroUINotificationAlert';

export { 
  default as NotificationContainer, 
  useNotificationContainer 
} from './NotificationContainer';

// Утилиты и хуки
export { default as useNotificationConfig } from '../../hooks/useNotificationConfig';
export type { 
  NotificationItem, 
  NotificationQueue 
} from '../../hooks/useNotificationConfig';

export {
  getNotificationConfig,
  getConfigByPriority,
  getConfigBySeverity,
  requiresUserAction,
  getNotificationClasses
} from '../../utils/notificationColorMapping';

export type {
  NotificationType,
  NotificationConfig,
  NotificationPriority,
  HeroUIColor,
  HeroUIVariant
} from '../../utils/notificationColorMapping'; 