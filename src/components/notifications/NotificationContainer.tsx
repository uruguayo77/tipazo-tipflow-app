import React, { useState, useEffect, useCallback } from 'react';
import { HeroUINotificationAlert } from './HeroUINotificationAlert';
import { useNotificationConfig, type NotificationItem } from '../../hooks/useNotificationConfig';
import { type NotificationType } from '../../utils/notificationColorMapping';
import { useTypedLanguage } from '../../i18n/hooks/useTypedLanguage';
import { createPortal } from 'react-dom';

interface NotificationPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

interface NotificationContainerProps {
  /** Максимальное количество видимых уведомлений */
  maxVisible?: number;
  /** Позиция контейнера уведомлений */
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  /** Кастомная позиция */
  customPosition?: NotificationPosition;
  /** CSS классы для контейнера */
  className?: string;
  /** Использовать портал для рендера */
  usePortal?: boolean;
  /** Селектор для портала */
  portalTarget?: string;
  /** Глобальные настройки для всех уведомлений */
  globalConfig?: {
    autoClose?: number | false;
    showCloseButton?: boolean;
    animated?: boolean;
    compact?: boolean;
  };
}

/**
 * Контейнер-оркестратор для всех уведомлений приложения
 * Обеспечивает централизованное управление и единообразный дизайн
 */
export const NotificationContainer: React.FC<NotificationContainerProps> = ({
  maxVisible = 3, // теперь по умолчанию 3
  position = 'top-right',
  customPosition,
  className = '',
  usePortal = true,
  portalTarget = 'body',
  globalConfig = {}
}) => {
  const { t } = useTypedLanguage();
  const {
    notifications,
    hideNotification,
    hideAll,
    activeCount,
    hasUrgent
  } = useNotificationConfig();

  const [containerElement, setContainerElement] = useState<HTMLElement | null>(null);
  // Новое состояние для количества видимых уведомлений
  const [visibleCount, setVisibleCount] = useState(maxVisible);

  // Сброс visibleCount при изменении количества уведомлений или maxVisible
  useEffect(() => {
    setVisibleCount(maxVisible);
  }, [activeCount, maxVisible]);

  // Инициализация портала
  useEffect(() => {
    if (usePortal) {
      const target = document.querySelector(portalTarget) || document.body;
      setContainerElement(target as HTMLElement);
    }
  }, [usePortal, portalTarget]);

  // Получение CSS классов для позиционирования
  const getPositionClasses = useCallback((): string => {
    if (customPosition) {
      return 'fixed'; // Кастомная позиция будет применена через style
    }

    const baseClasses = 'fixed z-50';
    
    switch (position) {
      case 'top-right':
        return `${baseClasses} top-4 right-4`;
      case 'top-left':
        return `${baseClasses} top-4 left-4`;
      case 'bottom-right':
        return `${baseClasses} bottom-4 right-4`;
      case 'bottom-left':
        return `${baseClasses} bottom-4 left-4`;
      case 'top-center':
        return `${baseClasses} top-4 left-1/2 transform -translate-x-1/2`;
      case 'bottom-center':
        return `${baseClasses} bottom-4 left-1/2 transform -translate-x-1/2`;
      default:
        return `${baseClasses} top-4 right-4`;
    }
  }, [position, customPosition]);

  // Получение стиля для кастомной позиции
  const getCustomStyle = useCallback((): React.CSSProperties | undefined => {
    if (!customPosition) return undefined;
    
    return {
      zIndex: 50,
      pointerEvents: 'none',
      ...customPosition
    };
  }, [customPosition]);

  // Фильтрация и сортировка уведомлений
  const sortedNotifications = notifications
    .filter(notification => notification.isVisible)
    .sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.config.priority] - priorityOrder[a.config.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });
  const visibleNotifications = sortedNotifications.slice(0, visibleCount);
  const hiddenCount = sortedNotifications.length - visibleCount;

  // Обработчик закрытия уведомления
  const handleNotificationClose = useCallback((id: string) => {
    hideNotification(id);
  }, [hideNotification]);

  // Рендер уведомлений
  const renderNotifications = () => {
    if (visibleNotifications.length === 0) {
      return null;
    }

    return (
      <div 
        className={`${getPositionClasses()} ${className}`}
        style={getCustomStyle()}
      >
        <div className="space-y-3 max-w-sm w-full">
          {/* Индикатор общего количества уведомлений */}
          {hiddenCount > 0 && (
            <div className="text-center">
              <div className="inline-flex items-center px-3 py-1 bg-black/60 backdrop-blur-sm rounded-full text-xs text-white/80 pointer-events-auto">
                <button
                  onClick={() => setVisibleCount(c => Math.min(c + 3, sortedNotifications.length))}
                  className="font-semibold text-white/90 hover:underline hover:text-white cursor-pointer focus:outline-none pointer-events-auto"
                  style={{ background: 'none', border: 'none', padding: 0, margin: 0 }}
                >
                  +{hiddenCount} больше уведомлений
                </button>
                <button
                  onClick={hideAll}
                  className="ml-2 text-white/60 hover:text-white/90 transition-colors"
                >
                  Скрыть все
                </button>
              </div>
            </div>
          )}

          {/* Уведомления */}
          {visibleNotifications.map((notification, index) => (
            <div
              key={notification.id}
              className="transform transition-all duration-300"
              style={{
                transform: `translateY(${index * 4}px)`,
                zIndex: 100 - index
              }}
            >
              <HeroUINotificationAlert
                type={notification.type}
                title={notification.title}
                message={notification.message}
                severity={notification.severity}
                isVisible={notification.isVisible}
                onClose={() => handleNotificationClose(notification.id)}
                onAction={notification.onAction}
                showCloseButton={globalConfig.showCloseButton ?? notification.config.priority !== 'urgent'}
                compact={globalConfig.compact ?? false}
                animated={globalConfig.animated ?? true}
                className="shadow-lg"
                customConfig={{
                  autoClose: globalConfig.autoClose ?? notification.config.autoClose,
                  // Urgent уведомления всегда solid variant
                  ...(notification.config.priority === 'urgent' && {
                    variant: 'solid' as const
                  })
                }}
              />
            </div>
          ))}

          {/* Быстрые действия для urgent уведомлений */}
          {hasUrgentNotifications && (
            <div className="mb-3 p-2 bg-red-900/20 border border-red-500/30 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-red-300 text-sm font-medium animate-pulse">
                  {t('notifications.urgent.active') || 'Critical alerts active'}
                </span>
                <button
                  onClick={() => {
                    // Скрываем только urgent уведомления
                    notifications
                      .filter(n => n.config.priority === 'urgent')
                      .forEach(n => hideNotification(n.id));
                  }}
                  className="text-red-400 hover:text-red-300 text-xs underline transition-colors"
                >
                  {t('notifications.urgent.hide') || 'Hide critical'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Использование портала или обычный рендер
  if (usePortal && containerElement) {
    return createPortal(renderNotifications(), containerElement);
  }

  return renderNotifications();
};

/**
 * Hook для удобного создания и показа уведомлений
 */
export const useNotificationContainer = () => {
  const { showNotification, hideNotification, hideAll } = useNotificationConfig();

  const showAlert = useCallback((
    type: NotificationType,
    title: string,
    message: string,
    options?: {
      severity?: number;
      onAction?: () => void;
      actionText?: string;
      autoClose?: number | false;
    }
  ) => {
    return showNotification(type, title, message, {
      severity: options?.severity,
      onAction: options?.onAction,
      customConfig: {
        autoClose: options?.autoClose
      }
    });
  }, [showNotification]);

  const showSuccess = useCallback((title: string, message: string) => {
    return showAlert('success', title, message, { autoClose: 3000 });
  }, [showAlert]);

  const showError = useCallback((title: string, message: string) => {
    return showAlert('error', title, message, { autoClose: 5000 });
  }, [showAlert]);

  const showWarning = useCallback((title: string, message: string) => {
    return showAlert('warning', title, message, { autoClose: 4000 });
  }, [showAlert]);

  const showInfo = useCallback((title: string, message: string) => {
    return showAlert('info', title, message, { autoClose: 3000 });
  }, [showAlert]);

  return {
    showAlert,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideNotification,
    hideAll
  };
};

export default NotificationContainer; 