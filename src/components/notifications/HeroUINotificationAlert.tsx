import React, { useState, useEffect, useRef } from 'react';
import { Alert, Button } from '@heroui/react';
import { X, ExternalLink } from 'lucide-react';
import { 
  type NotificationType, 
  type NotificationConfig, 
  getNotificationConfig,
  getNotificationClasses
} from '../../utils/notificationColorMapping';
import { useTypedLanguage } from '../../i18n/hooks/useTypedLanguage';

export interface NotificationAlertProps {
  /** Тип уведомления для определения цветовой схемы */
  type: NotificationType;
  /** Заголовок уведомления */
  title: string;
  /** Текст сообщения */
  message: string;
  /** Уровень серьезности (1-5) для динамической настройки */
  severity?: number;
  /** Видимость уведомления */
  isVisible: boolean;
  /** Callback при закрытии */
  onClose?: () => void;
  /** Callback при нажатии кнопки действия */
  onAction?: () => void;
  /** Текст кнопки действия */
  actionText?: string;
  /** Пользовательская конфигурация для переопределения */
  customConfig?: Partial<NotificationConfig>;
  /** Дополнительные CSS классы */
  className?: string;
  /** Показать кнопку закрытия */
  showCloseButton?: boolean;
  /** Компактный режим */
  compact?: boolean;
  /** Анимация появления */
  animated?: boolean;
}

/**
 * HeroUI Alert компонент с цветовым кодированием критичности
 * Поддерживает автозакрытие, локализацию и accessibility
 */
export const HeroUINotificationAlert: React.FC<NotificationAlertProps> = ({
  type,
  title,
  message,
  severity,
  isVisible = true,
  onClose,
  onAction,
  actionText,
  customConfig,
  className = '',
  showCloseButton = true,
  compact = false,
  animated = true
}) => {
  const { t } = useTypedLanguage();
  const [internalVisible, setInternalVisible] = useState(isVisible);
  const [isClosing, setIsClosing] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const alertRef = useRef<HTMLDivElement>(null);

  // Получение конфигурации уведомления
  const baseConfig = getNotificationConfig(type, severity);
  const config = { ...baseConfig, ...customConfig };
  const Icon = config.icon;

  // Обновление видимости при изменении props
  useEffect(() => {
    setInternalVisible(isVisible);
    if (!isVisible && !isClosing) {
      handleClose();
    }
  }, [isVisible]);

  // Настройка автозакрытия
  useEffect(() => {
    if (config.autoClose !== false && internalVisible) {
      timeoutRef.current = setTimeout(() => {
        handleClose();
      }, config.autoClose);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [config.autoClose, internalVisible]);

  // Очистка таймера при размонтировании
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Обработка закрытия с анимацией
  const handleClose = () => {
    if (isClosing) return;
    
    setIsClosing(true);
    
    if (animated) {
      // Анимация исчезновения
      setTimeout(() => {
        setInternalVisible(false);
        if (onClose) {
          onClose();
        }
      }, 300);
    } else {
      setInternalVisible(false);
      if (onClose) {
        onClose();
      }
    }
  };

  // Обработка действия
  const handleAction = () => {
    if (onAction) {
      onAction();
    }
    // Автозакрытие после действия для некритических уведомлений
    if (config.priority !== 'urgent') {
      handleClose();
    }
  };

  // Клавиатурные события для accessibility
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && showCloseButton) {
      handleClose();
    }
  };

  // Не рендерить, если не видно
  if (!internalVisible) {
    return null;
  }

  // CSS классы
  const alertClasses = [
    getNotificationClasses(config),
    animated ? 'animate-in slide-in-from-top-2 duration-300' : '',
    isClosing ? 'animate-out slide-out-to-top-2 duration-300' : '',
    compact ? 'py-2' : 'py-3',
    className
  ].filter(Boolean).join(' ');

  // Локализованные тексты
  const getLocalizedTitle = () => {
    if (title) return title;
    
    // Унифицированные fallback заголовки
    switch (type) {
      case 'zone_entry':
        return t('notifications.unified.zone_entry.title') || 'Zone Alert';
      case 'incident_nearby':
        return t('notifications.unified.incidentNearby.title') || 'Security Alert';
      case 'time_risk':
      case 'weather_risk':
        return t('notifications.unified.incidentNearby.title') || 'Security Alert';
      case 'success':
        return t('notifications.success.title') || 'Success';
      case 'error':
        return t('notifications.error.title') || 'Error';
      default:
        return t('notifications.unified.system.title') || 'RADAR Update';
    }
  };

  const getLocalizedMessage = () => {
    if (message) return message;
    
    // Унифицированные fallback сообщения
    switch (type) {
      case 'zone_entry':
        return t('notifications.unified.zone_entry.message') || 'You are inside a risk zone. Open RADAR for more information.';
      case 'incident_nearby':
        return t('notifications.unified.incidentNearby.message') || 'An incident has been reported in your area. Open RADAR to stay informed.';
      case 'time_risk':
      case 'weather_risk':
        return t('notifications.unified.incidentNearby.message') || 'An incident has been reported in your area. Open RADAR to stay informed.';
      default:
        return t('notifications.unified.system.message') || 'There\'s a system update. Open RADAR for more information.';
    }
  };

  const getLocalizedActionText = () => {
    if (actionText) return actionText;
    
    // Унифицированные призывы к действию
    switch (type) {
      case 'zone_entry':
        return t('notifications.unified.zone_entry.callToAction') || 'Open RADAR for details';
      case 'incident_nearby':
        return t('notifications.unified.incidentNearby.callToAction') || 'Open RADAR for details';
      default:
        return t('notifications.unified.system.callToAction') || 'Open RADAR for info';
    }
  };

  return (
    <div 
      ref={alertRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="alert"
      aria-live={config.priority === 'urgent' ? 'assertive' : 'polite'}
      aria-describedby={`notification-${type}-description`}
      className={`relative ${animated ? 'transition-all duration-300' : ''}`}
    >
      <Alert
        color={config.color}
        variant={config.variant}
        isVisible={internalVisible}
        title={
          <div className="flex items-center gap-2">
            <Icon 
              size={compact ? 16 : 20} 
              className={`${config.priority === 'urgent' ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span className={`font-medium ${compact ? 'text-sm' : 'text-base'}`}>
              {getLocalizedTitle()}
            </span>
          </div>
        }
        description={
          <div id={`notification-${type}-description`}>
            <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-90 mb-2`}>
              {getLocalizedMessage()}
            </p>
            
            {/* Кнопки действий */}
            <div className="flex items-center gap-2 mt-3">
              {onAction && (
                <Button
                  size={compact ? 'sm' : 'md'}
                  color={config.color}
                  variant="flat"
                  onPress={handleAction}
                  startContent={<ExternalLink size={14} />}
                  className="text-xs"
                >
                  {getLocalizedActionText()}
                </Button>
              )}
              
              {showCloseButton && (
                <Button
                  size={compact ? 'sm' : 'md'}
                  variant="light"
                  isIconOnly
                  onPress={handleClose}
                  aria-label={t('common.close')}
                  className="ml-auto"
                >
                  <X size={compact ? 14 : 16} />
                </Button>
              )}
            </div>
          </div>
        }
        className={alertClasses}
        onClose={showCloseButton ? handleClose : undefined}
      />
      
      {/* Индикатор автозакрытия */}
      {config.autoClose !== false && internalVisible && (
        <div 
          className="absolute bottom-0 left-0 h-1 bg-current opacity-30 animate-pulse"
          style={{
            width: '100%',
            animation: `shrink ${config.autoClose}ms linear`
          }}
        />
      )}
      
      {/* Стили для анимации автозакрытия */}
      <style jsx>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};

export default HeroUINotificationAlert; 