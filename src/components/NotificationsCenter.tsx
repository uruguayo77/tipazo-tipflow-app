import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Notification, NotificationFilter, NotificationStats } from '@/types/notifications';
import { en as enLocale } from '@/i18n/locales/en';
import { es as esLocale } from '@/i18n/locales/es';
import { useNotifications } from '@/hooks/useNotifications';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import { es, enUS } from 'date-fns/locale';

interface NotificationsCenterProps {
  onNotificationClick?: (notification: Notification) => void;
}

const NotificationsCenter: React.FC<NotificationsCenterProps> = ({ onNotificationClick }) => {
  const { language } = useLanguage();
  const t = language === 'en' ? enLocale.notifications : esLocale.notifications;
  const { stats, markAllAsRead, markAsRead, refreshStats } = useNotifications();
  
  // State
  const [filter, setFilter] = useState<NotificationFilter>({ type: 'all' });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  // Initialize data - будет заменено на реальные данные из Supabase
  useEffect(() => {
    // TODO: Реализовать загрузку реальных уведомлений из Supabase
    // fetchNotifications();
  }, []);

  // Filter notifications
  const filteredNotifications = notifications.filter(notification => {
    if (filter.type === 'unread') return !notification.is_read;
    if (filter.type === 'archived') return false; // Mock archived filter
    return true;
  });

  // Format time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return t.time.now;
    if (diffInMinutes < 60) return t.time.minutesAgo(diffInMinutes);
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return t.time.hoursAgo(diffInHours);
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return t.time.yesterday;
    if (diffInDays < 7) return t.time.daysAgo(diffInDays);
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return t.time.weeksAgo(diffInWeeks);
    
    const diffInMonths = Math.floor(diffInDays / 30);
    return t.time.monthsAgo(diffInMonths);
  };

  // Handle notification click
  const handleNotificationClick = (notification: Notification) => {
    if (!notification.is_read) {
      // Mark as read
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n)
      );
      markAsRead(notification.id);
    }
    
    if (onNotificationClick) {
      onNotificationClick(notification);
    }
  };

  // Mark all as read - теперь используем функцию из хука
  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  // Get notification icon
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'like':
        return '❤️';
      case 'comment':
        return '💬';
      case 'follow':
        return '👤';
      case 'mention':
        return '@';
      case 'confirm':
        return '✅';
      case 'reject':
        return '❌';
      case 'file_upload':
        return '📁';
      default:
        return '🔔';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Mark all as read button */}
      <div className="flex items-center justify-between p-4 border-b border-border/30 flex-shrink-0">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleMarkAllAsRead}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          {t.markAllAsRead}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={filter.type || 'all'} onValueChange={(value) => setFilter({ ...filter, type: value as any })} className="flex flex-col flex-1 min-h-0">
        <TabsList className="grid w-full grid-cols-3 mx-4 mt-4 flex-shrink-0">
          <TabsTrigger value="all" className="flex items-center gap-2 text-sm">
            {t.all}
            <Badge variant="secondary" className="text-xs h-4 px-1">
              {stats?.total || 0}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="unread" className="flex items-center gap-2 text-sm">
            {t.unread}
            <Badge variant="secondary" className="text-xs h-4 px-1">
              {stats?.unread || 0}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2 text-sm">
            {t.archive}
            <Badge variant="secondary" className="text-xs h-4 px-1">
              {stats?.archived || 0}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* Content */}
        <TabsContent value={filter.type || 'all'} className="flex-1 overflow-hidden min-h-0 mt-4">
          <ScrollArea className="h-full px-4">
            {filteredNotifications.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                {filter.type === 'unread' ? t.empty.unread : 
                 filter.type === 'archived' ? t.empty.archive : 
                 t.empty.all}
              </div>
            ) : (
              <div className="space-y-3 py-4">
                {filteredNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 rounded-lg cursor-pointer transition-colors hover:bg-accent/50 ${
                      !notification.is_read ? 'bg-accent/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative flex-shrink-0">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={notification.actor_avatar} />
                          <AvatarFallback className="text-sm">
                            {notification.actor_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        {!notification.is_read && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full border-2 border-background" />
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-relaxed">
                            {t.messages[notification.type]?.(notification.actor_name, notification.metadata) || notification.message}
                          </p>
                          <span className="text-xs text-muted-foreground flex-shrink-0">
                            {formatTime(notification.created_at)}
                          </span>
                        </div>
                        
                        {notification.metadata?.file_name && (
                          <div className="flex items-center gap-2 mt-2 p-2 bg-accent/30 rounded-md">
                            <div className="p-1 bg-purple-100 rounded">
                              <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M4 4v12h12V8.414L12.414 4H4zm8 0l4 4h-4V4z"/>
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">
                                {notification.metadata.file_name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {notification.metadata.file_size}
                              </p>
                            </div>
                          </div>
                        )}
                        
                        {notification.type === 'follow' && (
                          <div className="flex gap-2 mt-2">
                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-xs h-7">
                              {t.actions.accept}
                            </Button>
                            <Button size="sm" variant="outline" className="text-xs h-7">
                              {t.actions.decline}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <div className="flex items-center justify-between p-4 border-t border-border/30 flex-shrink-0">
        <Button variant="ghost" size="sm" className="text-sm">
          {t.settings}
        </Button>
        <Button variant="ghost" size="sm" className="text-sm">
          {t.archiveAll}
        </Button>
      </div>
    </div>
  );
};

export default NotificationsCenter; 