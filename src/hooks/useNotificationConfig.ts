import { useState, useCallback, useRef, useEffect } from 'react';
import { 
  getNotificationConfig, 
  getConfigByPriority, 
  getConfigBySeverity,
  requiresUserAction,
  getNotificationClasses,
  type NotificationType, 
  type NotificationConfig, 
  type NotificationPriority 
} from '../utils/notificationColorMapping';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  config: NotificationConfig;
  isVisible: boolean;
  timestamp: Date;
  severity?: number;
  onClose?: () => void;
  onAction?: () => void;
}

export interface NotificationQueue {
  urgent: NotificationItem[];
  high: NotificationItem[];
  medium: NotificationItem[];
  low: NotificationItem[];
}

interface UseNotificationConfigReturn {
  // Основные методы
  getConfig: (type: NotificationType, severity?: number) => NotificationConfig;
  showNotification: (
    type: NotificationType,
    title: string,
    message: string,
    options?: {
      severity?: number;
      onClose?: () => void;
      onAction?: () => void;
      customConfig?: Partial<NotificationConfig>;
    }
  ) => string;
  
  // Управление уведомлениями
  hideNotification: (id: string) => void;
  hideAll: () => void;
  hideByType: (type: NotificationType) => void;
  clearExpired: () => void;
  
  // Состояние
  notifications: NotificationItem[];
  queue: NotificationQueue;
  activeCount: number;
  hasUrgent: boolean;
  
  // Утилиты
  getConfigByPriority: (priority: NotificationPriority) => Partial<NotificationConfig>;
  getConfigBySeverity: (severity: number) => NotificationConfig;
  getClasses: (config: NotificationConfig) => string;
  isActionRequired: (type: NotificationType) => boolean;
}

/**
 * Hook для управления HeroUI Alert уведомлениями
 * Обеспечивает цветовое кодирование, автозакрытие и приоритизацию
 */
export const useNotificationConfig = (): UseNotificationConfigReturn => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const timeoutRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const notificationIdCounter = useRef(0);

  // Генерация уникального ID
  const generateId = useCallback((): string => {
    notificationIdCounter.current += 1;
    return `notification_${Date.now()}_${notificationIdCounter.current}`;
  }, []);

  // Получение конфигурации уведомления
  const getConfig = useCallback((type: NotificationType, severity?: number): NotificationConfig => {
    return getNotificationConfig(type, severity);
  }, []);

  // Создание уведомления
  const showNotification = useCallback((
    type: NotificationType,
    title: string,
    message: string,
    options: {
      severity?: number;
      onClose?: () => void;
      onAction?: () => void;
      customConfig?: Partial<NotificationConfig>;
    } = {}
  ): string => {
    const id = generateId();
    const baseConfig = getNotificationConfig(type, options.severity);
    const finalConfig = { ...baseConfig, ...options.customConfig };

    const notification: NotificationItem = {
      id,
      type,
      title,
      message,
      config: finalConfig,
      isVisible: true,
      timestamp: new Date(),
      severity: options.severity,
      onClose: options.onClose,
      onAction: options.onAction
    };

    setNotifications(prev => {
      // Удаляем старые уведомления того же типа, если нужно
      const filtered = type === 'zone_entry' 
        ? prev.filter(n => n.type !== 'zone_entry') // Заменяем zone_entry уведомления
        : prev;
      
      // Добавляем новое уведомление с сортировкой по приоритету
      const updated = [...filtered, notification].sort((a, b) => {
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
        return priorityOrder[b.config.priority] - priorityOrder[a.config.priority];
      });

      return updated;
    });

    // Настройка автозакрытия
    if (finalConfig.autoClose !== false) {
      const timeout = setTimeout(() => {
        hideNotification(id);
      }, finalConfig.autoClose);
      
      timeoutRefs.current.set(id, timeout);
    }

    return id;
  }, [generateId]);

  // Скрытие уведомления
  const hideNotification = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, isVisible: false }
          : notification
      )
    );

    // Очистка таймера
    const timeout = timeoutRefs.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeoutRefs.current.delete(id);
    }

    // Полное удаление через анимацию (300ms)
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 300);
  }, []);

  // Скрытие всех уведомлений
  const hideAll = useCallback(() => {
    notifications.forEach(notification => {
      if (notification.onClose) {
        notification.onClose();
      }
    });

    setNotifications(prev => 
      prev.map(notification => ({ ...notification, isVisible: false }))
    );

    // Очистка всех таймеров
    timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
    timeoutRefs.current.clear();

    // Полная очистка
    setTimeout(() => {
      setNotifications([]);
    }, 300);
  }, [notifications]);

  // Скрытие по типу
  const hideByType = useCallback((type: NotificationType) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.type === type 
          ? { ...notification, isVisible: false }
          : notification
      )
    );

    // Полная очистка по типу
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.type !== type));
    }, 300);
  }, []);

  // Очистка просроченных
  const clearExpired = useCallback(() => {
    const now = Date.now();
    const expiredIds: string[] = [];

    notifications.forEach(notification => {
      if (notification.config.autoClose !== false) {
        const elapsed = now - notification.timestamp.getTime();
        if (elapsed > notification.config.autoClose) {
          expiredIds.push(notification.id);
        }
      }
    });

    expiredIds.forEach(id => hideNotification(id));
  }, [notifications, hideNotification]);

  // Очистка таймеров при размонтировании
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current.clear();
    };
  }, []);

  // Вычисляемые свойства
  const queue: NotificationQueue = {
    urgent: notifications.filter(n => n.config.priority === 'urgent'),
    high: notifications.filter(n => n.config.priority === 'high'),
    medium: notifications.filter(n => n.config.priority === 'medium'),
    low: notifications.filter(n => n.config.priority === 'low')
  };

  const activeCount = notifications.filter(n => n.isVisible).length;
  const hasUrgent = queue.urgent.length > 0;

  return {
    // Основные методы
    getConfig,
    showNotification,
    
    // Управление уведомлениями
    hideNotification,
    hideAll,
    hideByType,
    clearExpired,
    
    // Состояние
    notifications,
    queue,
    activeCount,
    hasUrgent,
    
    // Утилиты
    getConfigByPriority,
    getConfigBySeverity,
    getClasses: getNotificationClasses,
    isActionRequired: requiresUserAction
  };
};

export default useNotificationConfig; 