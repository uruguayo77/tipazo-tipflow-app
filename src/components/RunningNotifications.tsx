
import React, { useState, useEffect } from 'react';
import { SmartNotification } from '@/types/notifications';
import { X } from 'lucide-react';
import { HeroUINotificationAlert } from './notifications/HeroUINotificationAlert';
import { useNotificationConfig } from '@/hooks/useNotificationConfig';
import { 
  type NotificationType, 
  getNotificationConfig 
} from '@/utils/notificationColorMapping';

interface RunningNotificationsProps {
  notifications: SmartNotification[];
  onDismiss: (id: string) => void;
}

const RunningNotifications: React.FC<RunningNotificationsProps> = ({
  notifications,
  onDismiss
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { getConfig } = useNotificationConfig();

  useEffect(() => {
    if (notifications.length === 0) {
      setIsVisible(false);
      return;
    }

    setIsVisible(true);
    
    // Устанавливаем таймер только если уведомлений больше одного
    if (notifications.length > 1) {
      const interval = setInterval(() => {
        setIsTransitioning(true);
        
        // Короткая анимация перехода
        setTimeout(() => {
          setCurrentIndex((prevIndex) => 
            prevIndex >= notifications.length - 1 ? 0 : prevIndex + 1
          );
          setIsTransitioning(false);
        }, 200);
      }, 4000); // Меняем каждые 4 секунды

      return () => clearInterval(interval);
    }
  }, [notifications.length]);

  if (!isVisible || notifications.length === 0) {
    return null;
  }

  const currentNotification = notifications[currentIndex];

  // Конвертация типа уведомления из SmartNotification в NotificationType
  const mapNotificationType = (type: SmartNotification['type']): NotificationType => {
    switch (type) {
      case 'zone_entry': return 'zone_entry';
      case 'time_risk': return 'time_risk';
      case 'incident_nearby': return 'incident_nearby';
      case 'weather_risk': return 'weather_risk';
      case 'crowd_density': return 'crowd_density';
      case 'ai_prediction': return 'ai_prediction';
      case 'traffic_alert': return 'traffic_alert';
      default: return 'info';
    }
  };

  // Конвертация приоритета в severity (1-5)
  const mapPriorityToSeverity = (priority: SmartNotification['priority']): number => {
    switch (priority) {
      case 'urgent': return 5;
      case 'high': return 4;
      case 'medium': return 3;
      case 'low': return 2;
      default: return 1;
    }
  };

  const notificationType = mapNotificationType(currentNotification.type);
  const severity = mapPriorityToSeverity(currentNotification.priority);
  const config = getConfig(notificationType, severity);

  // Создание компактного сообщения для бегущих уведомлений
  const createCompactMessage = (notification: SmartNotification): string => {
    let message = notification.message;
    
    // Добавляем только самую важную информацию для компактности
    if (notification.location.address) {
      // Сокращаем адрес до основных частей
      const shortAddress = notification.location.address.split(',')[0];
      message += ` (${shortAddress})`;
    }
    
    return message;
  };

  return (
    <div className="fixed top-16 left-0 right-0 z-40 mx-4">
      <div 
        className={`transform transition-all duration-300 ${
          isTransitioning ? 'scale-95 opacity-50' : 'scale-100 opacity-100'
        }`}
      >
        <HeroUINotificationAlert
          type={notificationType}
          title={currentNotification.title}
          message={createCompactMessage(currentNotification)}
          severity={severity}
          isVisible={!isTransitioning}
          compact={true}
          animated={true}
          showCloseButton={false} // Используем кастомную кнопку закрытия
          className="bg-black/90 backdrop-blur-md border border-white/20 shadow-2xl"
          customConfig={{
            // Отключаем автозакрытие для бегущих уведомлений
            autoClose: false,
            // Делаем более заметными для urgent уведомлений
            ...(currentNotification.priority === 'urgent' && {
              variant: 'solid' as const
            })
          }}
        />
        
        {/* Кастомные элементы поверх HeroUI Alert */}
        <div className="absolute top-2 right-2 flex items-center space-x-2">
          {/* Счетчик уведомлений */}
          {notifications.length > 1 && (
            <div className="bg-black/60 backdrop-blur-sm rounded-full px-2 py-1">
              <span className="text-xs text-white/80 font-medium">
                {currentIndex + 1}/{notifications.length}
              </span>
            </div>
          )}
          
          {/* Кнопка закрытия */}
          <button
            onClick={() => onDismiss(currentNotification.id)}
            className="bg-black/60 backdrop-blur-sm rounded-full p-1.5 text-white/70 hover:text-white hover:bg-black/80 transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        
        {/* Индикатор прогресса для множественных уведомлений */}
        {notifications.length > 1 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30 rounded-b-lg overflow-hidden">
            <div 
              className={`h-full transition-all duration-4000 ease-linear ${
                config.color === 'danger' ? 'bg-gradient-to-r from-red-500 to-red-400' :
                config.color === 'warning' ? 'bg-gradient-to-r from-orange-500 to-yellow-400' :
                config.color === 'primary' ? 'bg-gradient-to-r from-blue-500 to-purple-400' :
                config.color === 'success' ? 'bg-gradient-to-r from-green-500 to-green-400' :
                'bg-gradient-to-r from-gray-500 to-gray-400'
              }`}
              style={{ 
                width: `${((currentIndex + 1) / notifications.length) * 100}%`,
                animation: isTransitioning ? 'none' : undefined
              }}
            />
          </div>
        )}
        
        {/* Индикатор приоритета */}
        <div className="absolute top-2 left-2">
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${
            currentNotification.priority === 'urgent' ? 'bg-red-600 text-white animate-pulse' :
            currentNotification.priority === 'high' ? 'bg-orange-600 text-white' :
            currentNotification.priority === 'medium' ? 'bg-yellow-600 text-black' :
            'bg-blue-600 text-white'
          }`}>
            {currentNotification.priority.toUpperCase()}
          </div>
        </div>
      </div>
      
      {/* Дополнительные стили для анимации */}
      <style jsx>{`
        @keyframes pulse-border {
          0%, 100% { border-color: rgba(239, 68, 68, 0.5); }
          50% { border-color: rgba(239, 68, 68, 1); }
        }
        
        .urgent-border {
          animation: pulse-border 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default RunningNotifications;
