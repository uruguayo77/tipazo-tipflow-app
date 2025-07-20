import React from 'react';
import { useNavigate } from 'react-router-dom';
import NotificationsCenter from '@/components/NotificationsCenter';
import { Notification } from '@/types/notifications';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();

  const handleNotificationClick = (notification: Notification) => {
    // Навигация к соответствующему контенту
    switch (notification.source_type) {
      case 'social':
        navigate(`/community?post=${notification.source_id}`);
        break;
      case 'observation':
        navigate(`/main?observation=${notification.source_id}`);
        break;
      case 'incident':
        navigate(`/main?incident=${notification.source_id}`);
        break;
      case 'profile':
        navigate(`/profile?user=${notification.actor_id}`);
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header with back button */}
      <div className="flex items-center gap-3 p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
      </div>

      {/* Notifications Center */}
      <div className="flex-1 overflow-hidden">
        <NotificationsCenter onNotificationClick={handleNotificationClick} />
      </div>
    </div>
  );
};

export default NotificationsPage; 