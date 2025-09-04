
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X, AlertTriangle, Shield, Clock, MapPin, CheckCircle } from 'lucide-react';
import { SmartNotification } from '@/types/notifications';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatTimeAMPM } from '@/utils/locationUtils';

interface EnhancedNotificationsProps {
  notifications: SmartNotification[];
  onDismiss: (id: string) => void;
  onNotificationClick?: (lat: number, lng: number) => void;
}

const EnhancedNotifications: React.FC<EnhancedNotificationsProps> = ({ 
  notifications, 
  onDismiss,
  onNotificationClick
}) => {
  const { t } = useLanguage();

  console.log('EnhancedNotifications: Received notifications:', notifications.length, notifications);

  if (notifications.length === 0) {
    console.log('EnhancedNotifications: No notifications to display');
    return null;
  }

  const getPriorityColor = (priority: SmartNotification['priority']) => {
    switch (priority) {
      case 'urgent': return 'bg-gradient-to-br from-red-600 to-red-800 border-red-400 shadow-red-500/40';
      case 'high': return 'bg-gradient-to-br from-orange-600 to-orange-800 border-orange-400 shadow-orange-500/40';
      case 'medium': return 'bg-gradient-to-br from-yellow-600 to-yellow-800 border-yellow-400 shadow-yellow-500/40';
      case 'low': return 'bg-gradient-to-br from-blue-600 to-blue-800 border-blue-400 shadow-blue-500/40';
      case 'success': return 'bg-gradient-to-br from-green-600 to-green-800 border-green-400 shadow-green-500/40';
      default: return 'bg-gradient-to-br from-gray-600 to-gray-800 border-gray-400 shadow-gray-500/40';
    }
  };

  const getPriorityIcon = (priority: SmartNotification['priority']) => {
    switch (priority) {
      case 'urgent':
      case 'high':
        return <AlertTriangle className="w-4 h-4" />;
      case 'medium':
        return <Shield className="w-4 h-4" />;
      case 'low':
        return <Clock className="w-4 h-4" />;
      case 'success':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  // Унифицированные метки типов уведомлений
  const getTypeLabel = (type: SmartNotification['type']) => {
    switch (type) {
      case 'zone_entry': return 'Alerta de Zona';
      case 'incident_nearby': return 'Alerta de Seguridad';
      case 'friend_request': return 'Solicitud de Amistad';
      case 'community': return 'Actualización de Comunidad';
      case 'emergency': return 'Alerta de Emergencia';
      case 'traffic_alert': return 'Actualización de Tráfico';
      case 'time_risk': return 'Alerta de Seguridad';
      case 'weather_risk': return 'Alerta de Seguridad';
      case 'crowd_density': return 'Alerta de Seguridad';
      case 'ai_prediction': return 'Alerta de Seguridad';
      default: return 'Alerta de RADAR';
    }
  };

  const formatTime = (timestamp: Date) => {
    return formatTimeAMPM(timestamp);
  };

  return (
    <div className="px-6 py-4 space-y-3 bg-[#23272b] border-2 border-[#2d3237] backdrop-blur-md rounded-lg shadow-2xl">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white flex items-center">
          <AlertTriangle className="w-5 h-5 text-orange-400 animate-pulse mr-3 drop-shadow-[0_0_8px_rgba(255,115,0,0.8)]" style={{ filter: 'drop-shadow(0 0 8px #ff6600)' }} />
          Alertas de Seguridad ({notifications.length})
        </h3>
      </div>
      
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {notifications.slice(0, 3).map((notification) => (
          <Card 
            key={notification.id} 
            className={`${getPriorityColor(notification.priority)} backdrop-blur-md border-2 shadow-2xl animate-fade-in cursor-pointer hover:scale-[1.02] hover:shadow-3xl transform transition-all duration-300 hover:-translate-y-1`}
            onClick={() => onNotificationClick?.(notification.location.lat, notification.location.lng)}
          >
            <CardContent className="p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="p-2 rounded-full bg-white/20 backdrop-blur-sm text-white shadow-lg">
                      {getPriorityIcon(notification.priority)}
                    </div>
                    <Badge 
                      variant="outline" 
                      className="text-xs border-white/20 text-white/80 bg-white/5"
                    >
                      {getTypeLabel(notification.type)}
                    </Badge>
                    <span className="text-xs text-white/60">
                      {formatTime(notification.timestamp)}
                    </span>
                  </div>
                  
                  {/* Заголовок и сообщение остаются как есть из notification (на испанском) */}
                  <h4 className="font-semibold text-white/90 text-sm mb-1 line-clamp-1">
                    {notification.title}
                  </h4>
                  
                  <p className="text-white/70 text-xs mb-2 line-clamp-2">
                    {notification.message}
                  </p>
                  
                  <div className="flex items-center text-xs text-white/60">
                    <MapPin className="w-3 h-3 mr-1" />
                    <span className="truncate">{notification.location.address}</span>
                  </div>
                  
                  {notification.aiConfidence && (
                    <div className="mt-1">
                      <span className="text-xs text-blue-300/80">
                        Confianza IA: {Math.round(notification.aiConfidence * 100)}%
                      </span>
                    </div>
                  )}
                </div>
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismiss(notification.id);
                  }}
                  className="h-6 w-6 text-white/60 hover:text-white/90 hover:bg-white/10 ml-2 flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {/* Рекомендуемые действия остаются на испанском */}
              {notification.suggestedActions && notification.suggestedActions.length > 0 && (
                <div className="mt-2 pt-2 border-t border-white/10">
                  <p className="text-xs text-white/60 mb-1">Acciones recomendadas:</p>
                  <ul className="text-xs text-white/70 space-y-0.5">
                    {notification.suggestedActions.slice(0, 2).map((action, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-red-400 mr-1">•</span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        
        {notifications.length > 3 && (
          <div className="text-center py-2">
            <span className="text-xs text-white/50">
              +{notifications.length - 3} alertas más
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedNotifications;
