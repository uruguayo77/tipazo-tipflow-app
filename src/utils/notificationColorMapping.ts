import { 
  AlertTriangle, 
  Shield, 
  AlertCircle, 
  Clock, 
  MapPin, 
  Cloud, 
  Users, 
  Thermometer,
  Brain, 
  Car, 
  Info,
  CheckCircle, 
  Save, 
  Sync,
  LucideIcon 
} from 'lucide-react';

// Расширяем существующие типы из notifications.ts
export type NotificationType = 
  | 'zone_entry' 
  | 'time_risk' 
  | 'incident_nearby' 
  | 'weather_risk' 
  | 'crowd_density' 
  | 'ai_prediction' 
  | 'traffic_alert'
  | 'success'
  | 'error'
  | 'info'
  | 'warning';

export type HeroUIColor = 'danger' | 'warning' | 'primary' | 'success' | 'default';
export type HeroUIVariant = 'solid' | 'flat' | 'faded' | 'shadow';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface NotificationConfig {
  color: HeroUIColor;
  variant: HeroUIVariant;
  autoClose: number | false; // миллисекунды или false для ручного закрытия
  icon: LucideIcon;
  priority: NotificationPriority;
  description?: string;
}

/**
 * Цветовая схема критичности уведомлений:
 * 🔴 Critical (danger) - Неотложные угрозы
 * 🟠 High (warning) - Высокая важность  
 * 🟡 Medium (warning flat) - Средняя важность
 * 🔵 Info (primary) - Информационные
 * 🟢 Success (success) - Успешные действия
 */
export const getNotificationConfig = (
  type: NotificationType, 
  severity?: number
): NotificationConfig => {
  switch (type) {
    // 🔴 CRITICAL (Красный) - Неотложные угрозы
    case 'zone_entry':
      return {
        color: 'danger',
        variant: 'solid',
        autoClose: false, // Требует действия пользователя
        icon: AlertTriangle,
        priority: 'urgent',
        description: 'Вход в опасную зону'
      };

    case 'error':
      return {
        color: 'danger',
        variant: 'faded',
        autoClose: false,
        icon: AlertCircle,
        priority: 'high',
        description: 'Системная ошибка'
      };

    // 🟠 HIGH (Оранжевый) - Высокая важность
    case 'time_risk':
      return {
        color: 'warning',
        variant: 'solid',
        autoClose: 10000, // 10 секунд
        icon: Clock,
        priority: 'high',
        description: 'Временные риски'
      };

    case 'incident_nearby':
      return {
        color: 'warning',
        variant: 'solid',
        autoClose: 10000,
        icon: MapPin,
        priority: 'high',
        description: 'Инциденты рядом'
      };

    case 'warning':
      return {
        color: 'warning',
        variant: 'solid',
        autoClose: 8000,
        icon: AlertTriangle,
        priority: 'high',
        description: 'Предупреждение'
      };

    // 🟡 MEDIUM (Желтый) - Средняя важность
    case 'weather_risk':
      return {
        color: 'warning',
        variant: 'flat',
        autoClose: 7000, // 7 секунд
        icon: Cloud,
        priority: 'medium',
        description: 'Погодные условия'
      };

    case 'crowd_density':
      return {
        color: 'warning',
        variant: 'flat',
        autoClose: 7000,
        icon: Users,
        priority: 'medium',
        description: 'Плотность толпы'
      };

    // 🔵 INFO (Синий) - Информационные
    case 'ai_prediction':
      return {
        color: 'primary',
        variant: 'flat',
        autoClose: 5000, // 5 секунд
        icon: Brain,
        priority: 'medium',
        description: 'ИИ предсказания'
      };

    case 'traffic_alert':
      return {
        color: 'primary',
        variant: 'flat',
        autoClose: 5000,
        icon: Car,
        priority: 'low',
        description: 'Дорожная информация'
      };

    case 'info':
      return {
        color: 'primary',
        variant: 'faded',
        autoClose: 4000,
        icon: Info,
        priority: 'low',
        description: 'Информация'
      };

    // 🟢 SUCCESS (Зеленый) - Успешные действия
    case 'success':
      return {
        color: 'success',
        variant: 'flat',
        autoClose: 3000, // 3 секунды
        icon: CheckCircle,
        priority: 'low',
        description: 'Успешное действие'
      };

    default:
      // Fallback для неизвестных типов
      return {
        color: 'default',
        variant: 'faded',
        autoClose: 5000,
        icon: Info,
        priority: 'low',
        description: 'Уведомление'
      };
  }
};

/**
 * Получить конфигурацию на основе приоритета
 */
export const getConfigByPriority = (priority: NotificationPriority): Partial<NotificationConfig> => {
  switch (priority) {
    case 'urgent':
      return {
        color: 'danger',
        variant: 'solid',
        autoClose: false,
        icon: Shield
      };
    case 'high':
      return {
        color: 'warning',
        variant: 'solid',
        autoClose: 10000,
        icon: ExclamationTriangle
      };
    case 'medium':
      return {
        color: 'warning',
        variant: 'flat',
        autoClose: 7000,
        icon: AlertCircle
      };
    case 'low':
      return {
        color: 'primary',
        variant: 'faded',
        autoClose: 5000,
        icon: Info
      };
    default:
      return {
        color: 'default',
        variant: 'faded',
        autoClose: 4000,
        icon: Info
      };
  }
};

/**
 * Динамическая настройка на основе severity (1-5)
 */
export const getConfigBySeverity = (severity: number): NotificationConfig => {
  if (severity >= 5) {
    return {
      color: 'danger',
      variant: 'solid',
      autoClose: false,
      icon: AlertTriangle,
      priority: 'urgent',
      description: 'Критическая важность'
    };
  } else if (severity >= 4) {
    return {
      color: 'warning',
      variant: 'solid',
      autoClose: 10000,
      icon: ExclamationTriangle,
      priority: 'high',
      description: 'Высокая важность'
    };
  } else if (severity >= 3) {
    return {
      color: 'warning',
      variant: 'flat',
      autoClose: 7000,
      icon: AlertCircle,
      priority: 'medium',
      description: 'Средняя важность'
    };
  } else if (severity >= 2) {
    return {
      color: 'primary',
      variant: 'flat',
      autoClose: 5000,
      icon: Info,
      priority: 'low',
      description: 'Низкая важность'
    };
  } else {
    return {
      color: 'success',
      variant: 'faded',
      autoClose: 3000,
      icon: CheckCircle,
      priority: 'low',
      description: 'Информация'
    };
  }
};

/**
 * Получить все доступные типы уведомлений
 */
export const getAllNotificationTypes = (): NotificationType[] => [
  'zone_entry',
  'time_risk', 
  'incident_nearby',
  'weather_risk',
  'crowd_density',
  'ai_prediction',
  'traffic_alert',
  'success',
  'error',
  'info',
  'warning'
];

/**
 * Проверить, требует ли тип уведомления действия пользователя
 */
export const requiresUserAction = (type: NotificationType): boolean => {
  const config = getNotificationConfig(type);
  return config.autoClose === false;
};

/**
 * Получить CSS классы для кастомной стилизации
 */
export const getNotificationClasses = (config: NotificationConfig): string => {
  const baseClasses = 'transition-all duration-300 ease-in-out';
  const priorityClasses = {
    urgent: 'animate-pulse shadow-lg border-2',
    high: 'shadow-md border',
    medium: 'shadow-sm',
    low: 'shadow-none'
  };
  
  return `${baseClasses} ${priorityClasses[config.priority]}`;
}; 