import React, { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { SmartNotification, UserLocation } from '@/types/notifications';
import { filterActiveIncidents } from '@/utils/locationUtils';
import { realtimeService } from '@/services/realtimeService';
import { RealtimeChannel } from '@supabase/supabase-js';
import { UnifiedNotificationService } from '@/services/unifiedNotificationService';

interface SmartNotificationsProps {
  userLocation: { lat: number; lng: number } | null;
  alertRadius: number;
  onNotificationsGenerated: (notifications: SmartNotification[]) => void;
  showNearbyOnly?: boolean;
}

const SmartNotifications: React.FC<SmartNotificationsProps> = ({ 
  userLocation, 
  alertRadius,
  onNotificationsGenerated,
  showNearbyOnly = false
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const notifChannelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    console.log('=== SmartNotifications: Starting ===');
    
    if (!userLocation || !user) {
      console.log('SmartNotifications: No user location or user - skipping');
      onNotificationsGenerated([]);
      return;
    }

    const loadNotifications = async () => {
      try {
        console.log('SmartNotifications: Loading incidents from database...');
        
        // Загружаем инциденты из базы
        const { data: incidents, error } = await supabase
          .from('incidents')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('SmartNotifications: Database error:', error);
          onNotificationsGenerated([]);
          return;
        }

        console.log('SmartNotifications: Found incidents:', incidents?.length || 0);

        if (!incidents || incidents.length === 0) {
          console.log('SmartNotifications: No incidents found');
          onNotificationsGenerated([]);
          return;
        }

        const notifications: SmartNotification[] = [];

        // Создаем уведомления для активных инцидентов
        incidents.forEach(incident => {
          // Проверяем, активен ли инцидент
          const incidentForTimeCheck = {
            id: incident.id,
            coordinates: {
              latitude: Number(incident.latitude),
              longitude: Number(incident.longitude)
            },
            type: incident.incident_type,
            description: incident.description,
            timestamp: new Date(incident.created_at),
            created_at: incident.created_at
          };

          const activeIncidents = filterActiveIncidents([incidentForTimeCheck]);
          if (activeIncidents.length === 0) {
            console.log(`SmartNotifications: Incident ${incident.id} expired - skipping`);
            return;
          }

          // Вычисляем расстояние
          const distance = calculateDistance(
            userLocation.lat, 
            userLocation.lng, 
            Number(incident.latitude), 
            Number(incident.longitude)
          );

          // Фильтруем по расстоянию если нужно
          const shouldInclude = !showNearbyOnly || distance <= alertRadius;

          if (shouldInclude) {
            // Получаем унифицированные тексты
            const unifiedTexts = UnifiedNotificationService.getIncidentNotification();
            
            const notification: SmartNotification = {
              id: `incident_${incident.id}`,
              type: 'incident_nearby',
              title: unifiedTexts.title,
              message: unifiedTexts.message,
              priority: UnifiedNotificationService.getPriorityByType('incident'),
              location: {
                lat: Number(incident.latitude),
                lng: Number(incident.longitude),
                address: incident.address || 'Ubicación'
              },
              timestamp: new Date(incident.created_at),
              actionRequired: false,
              suggestedActions: [unifiedTexts.callToAction],
              aiConfidence: 0.95
            };

            notifications.push(notification);
            console.log(`SmartNotifications: Created notification for incident ${incident.id}`);
          }
        });

        console.log('SmartNotifications: Generated notifications:', notifications.length);
        console.log('SmartNotifications: Calling onNotificationsGenerated...');
        
        onNotificationsGenerated(notifications);

      } catch (error) {
        console.error('SmartNotifications: Error:', error);
        onNotificationsGenerated([]);
      }
    };

    // Начальная загрузка
    loadNotifications();
    
    // Подписываемся на изменения в таблице incidents для мгновенного обновления
    if (!notifChannelRef.current) {
      notifChannelRef.current = realtimeService
        .getChannel(`incidents_notifications_${user?.id ?? 'anon'}`)
        .on(
          'postgres_changes',
          {
            event: '*', // Слушаем все изменения (INSERT, UPDATE, DELETE)
            schema: 'public',
            table: 'incidents'
          },
          (payload) => {
            console.log('SmartNotifications: Database change detected:', payload);
            loadNotifications(); // Перезагружаем уведомления при любом изменении
          }
        )
        .subscribe();
    }
    
    // Также обновляем каждые 60 секунд для подстраховки
    const interval = setInterval(loadNotifications, 60000);
    
    return () => {
      realtimeService.dropChannel(`incidents_notifications_${user?.id ?? 'anon'}`);
      notifChannelRef.current = null;
      clearInterval(interval);
    };
  }, [userLocation, alertRadius, user?.id, showNearbyOnly]);

  // Функция для вычисления расстояния
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const getIncidentTypeText = (type: string): string => {
    switch (type) {
      case 'theft': return 'Robo Reportado';
      case 'assault': return 'Asalto Reportado';
      case 'vandalism': return 'Vandalismo Reportado';
      case 'suspicious': return 'Actividad Sospechosa';
      case 'traffic_accident': return 'Accidente de Tráfico';
      default: return 'Incidente Reportado';
    }
  };

  // Определение критичности по типу инцидента
  const getPriorityByIncidentType = (type: string): SmartNotification['priority'] => {
    switch (type) {
      case 'suspicious':
        return 'low';
      case 'theft':
        return 'medium';
      case 'assault':
        return 'high';
      case 'traffic_accident':
        return 'medium';
      case 'vandalism':
        return 'low';
      default:
        return 'low';
    }
  };

  return null; // Этот компонент ничего не рендерит
};

export default SmartNotifications;
