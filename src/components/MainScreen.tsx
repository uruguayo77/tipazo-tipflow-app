import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, useMotionValue, useTransform, PanInfo, AnimatePresence } from 'framer-motion';
import { animate } from 'animejs';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PushNotifications, Token } from '@capacitor/push-notifications';
import { Preferences } from '@capacitor/preferences';
import { toast } from '@/hooks/use-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Bell, Settings, MessageCircle, Filter, Target, Clock, Info, Trash2, MoreVertical, ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTypedLanguage } from '@/i18n/hooks/useTypedLanguage';
import { useAppState } from '@/contexts/AppStateContext';
import { useOnboarding } from '@/hooks/useOnboarding';
import LanguageToggle from './LanguageToggle';
import SmartNotifications from './SmartNotifications';
import EnhancedNotifications from './EnhancedNotifications';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@/components/map/MapStyles.css';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole } from '@/hooks/useUserRole';
import { useIncidentsRealtime } from '@/hooks/useIncidentsRealtime';
import { useHistoricalIncidents } from '@/hooks/useHistoricalIncidents';

import { 
  filterActiveIncidents, 
  isIncidentExpired,
  getRemainingTime, 
  formatRemainingTime, 
  getTimeIndicatorColor, 
  INCIDENT_DURATION_LIMITS,
  formatTimeAMPM,
  formatDateTimeAMPM
} from '@/utils/locationUtils';
import { IncidentCleanupService } from '@/services/incidentCleanupService';
import UserDisplayWrapper from './UserDisplayWrapper';
import IncidentDetailDialog from './IncidentDetailDialog';
import ChatNotificationBox from './ChatNotificationBox';
import UserMenu from './UserMenu';
import { useNotifications } from '../hooks/useNotifications';
import { PushNotificationService } from '@/services/pushNotificationService';
import { SmartNotification } from '@/types/notifications';
import AlertRadiusDialog from './AlertRadiusDialog';
import { TrafficAnalysisService } from '@/services/trafficAnalysisService';
import { ErrorLogger } from '@/utils/errorLogger';
import { getAddressFromCoordinates } from '@/utils/geocoding';
import MiniMap from '@/components/ui/mini-map';
import type { FeatureCollection } from 'geojson';
import { DangerZoneMonitoringService } from '@/services/dangerZoneMonitoringService';
import { Geolocation } from '@capacitor/geolocation';
import { requestNotificationPermission, getFCMToken, uploadFCMTokenToSupabase, setupForegroundHandler } from '../services/pushNotificationService';
import '../services/testPushNotifications'; // Загружаем тестовые функции
import { startBackgroundTracking, stopBackgroundTracking } from '../services/backgroundLocationService';
import { Capacitor } from '@capacitor/core';
import UserService, { FriendRequest } from '@/services/userService';

interface Incident {
  id: string;
  type: 'theft' | 'assault' | 'vandalism' | 'suspicious' | 'traffic_accident';
  title: string;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
  severity: 'low' | 'medium' | 'high';
  photos?: string[];
  user_id?: string;
  created_at?: string;
  confirm_count?: number;
  reject_count?: number;
  user_reaction?: 'confirm' | 'reject' | null;
  comments?: any[];
}

// Helper to create GeoJSON from incidents
const createIncidentsGeoJSON = (incidents: any[], t: (key: string) => string): FeatureCollection => {
  return {
    type: 'FeatureCollection',
    features: incidents.map(incident => {
      const { latitude, longitude, id, title, incident_type, expired_at } = incident;
      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [longitude, latitude],
        },
        properties: {
          id,
          title,
          incident_type,
          expired_at,
        },
      };
    }),
  };
};

// NEW: Helper to create GeoJSON for historical heatmap
const createHistoricalHeatmapGeoJSON = (incidents: any[]): FeatureCollection => {
  return {
    type: 'FeatureCollection',
    features: incidents.map(incident => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [incident.longitude, incident.latitude],
      },
      properties: {
        weight: 0.7, // Assign a fixed, slightly lower weight to historical incidents
      },
    })),
  };
};

// Обновляем интерфейс Toast для поддержки duration
interface ExtendedToast extends Toast {
  duration?: number;
}

// Обновляем тип для getTypeLabel
const getTypeLabel = (type: string): string => {
  const labels: { [key: string]: string } = {
    'theft': tIncidents('type.theft'),
    'assault': tIncidents('type.assault'),
    'vandalism': tIncidents('type.vandalism'),
    'suspicious': tIncidents('type.suspicious'),
    'traffic_accident': tIncidents('type.traffic_accident')
  };
  return labels[type] || type;
};

const MainScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language } = useLanguage();
  const { t: tIncidents } = useTypedLanguage('incidents');
  const { user } = useAuth();
  const { getUserKey } = useOnboarding();
  const { isAdmin, canDeleteIncident } = useUserRole();
  const { stats: notificationStats } = useNotifications();
  const { incidents: rawIncidents, loading: incidentsLoading, refetch, updateIncidentReaction } = useIncidentsRealtime();
  
  // Инициализируем хук для исторических данных
  const { historicalIncidents, loading: historicalLoading, error: historicalError } = useHistoricalIncidents();
  
  const { 
    appState, 
    setTrafficAnalysisEnabled, 
    setTrafficVisible, 
    setHeatmapVisible, 
    setGeolocationEnabled,
    setUserLocation 
  } = useAppState();
  
  const mapRef = useRef<HTMLDivElement>(null);
  const geolocateControlRef = useRef<mapboxgl.GeolocateControl | null>(null);
  
  // Упрощенное преобразование данных для нового хука
  const incidents = React.useMemo(() => {
    return rawIncidents.map(incident => ({
      ...incident,
      type: incident.incident_type as 'theft' | 'assault' | 'vandalism' | 'suspicious' | 'traffic_accident',
      location: {
        lat: Number(incident.latitude),
        lng: Number(incident.longitude),
        address: incident.address || `${incident.latitude}, ${incident.longitude}`
      },
      coordinates: {
        latitude: Number(incident.latitude),
        longitude: Number(incident.longitude)
      },
      timestamp: new Date(incident.created_at),
      severity: incident.severity as 'low' | 'medium' | 'high',
      photos: incident.image_url ? [incident.image_url] : [],
      confirm_count: incident.confirm_count || 0,
      reject_count: incident.reject_count || 0,
      user_reaction: incident.user_reaction || null,
      comments: Array(incident.comments_count || 0).fill(null) // Создаем массив нужной длины для совместимости
    }));
  }, [rawIncidents]);
  
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [markers, setMarkers] = useState<Map<string, mapboxgl.Marker>>(new Map());
  const [isHistoricalVisible, setIsHistoricalVisible] = useState(false);
  
  // Состояния для опасных зон
  const [isDangerZonesVisible, setIsDangerZonesVisible] = useState(true); // Включаем по умолчанию
  const [dangerZonesData, setDangerZonesData] = useState<FeatureCollection | null>(null);
  
  // Новые состояния для фильтра уведомлений
  const [notificationFilter, setNotificationFilter] = useState<'all' | 'nearby'>('all');
  const [isRadiusDialogOpen, setIsRadiusDialogOpen] = useState(false);
  const [alertRadius, setAlertRadius] = useState(1000);
  const [isLegendOpen, setIsLegendOpen] = useState(false);
  
  // Состояние для анимаций
  const [isTrafficAnimating, setIsTrafficAnimating] = useState(false);
  const [trafficButtonText, setTrafficButtonText] = useState('🚗');
  const [isVibrating, setIsVibrating] = useState(false);
  
  // Состояние для выдвижной шторки с framer-motion
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(true);
  const sheetY = useMotionValue(0);
  const sheetHeight = useTransform(sheetY, [0, 300], [70, 25]);
  const mapHeight = useTransform(sheetY, [0, 300], [30, 75]);
  
  // Состояние для профиля пользователя
  const [userProfile, setUserProfile] = useState<{ username?: string | null; avatar_url?: string | null }>({ username: null, avatar_url: null });
  
  // Состояние для пользовательского меню
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  
  // Константы для шторки (iOS-подобные настройки)
  const SHEET_HEIGHT_EXPANDED = 70; // vh
  const SHEET_HEIGHT_COLLAPSED = 25; // vh
  const DRAG_THRESHOLD = 100; // px - увеличиваем порог для более стабильного поведения
  const VELOCITY_THRESHOLD = 800; // px/s - повышаем порог скорости
  const SNAP_POINT = 150; // px - точка привязки для плавного переключения
  
  // Используем состояния из контекста
  const isTrafficAnalysisEnabled = appState.isTrafficAnalysisEnabled;
  const isGeolocationEnabled = appState.isGeolocationEnabled;
  const isTrafficVisible = appState.isTrafficVisible;
  const isHeatmapVisible = appState.isHeatmapVisible;
  const userLocation = appState.userLocation;
  
  // Отладочные логи для состояний
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('📊 MainScreen: App state changed:', {
        isTrafficAnalysisEnabled,
        isGeolocationEnabled,
        isTrafficVisible,
        isHeatmapVisible,
        userLocation: userLocation ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}` : null
      });
    }
  }, [isTrafficAnalysisEnabled, isGeolocationEnabled, isTrafficVisible, isHeatmapVisible, userLocation]);
  
  const [trafficAnalysisService] = useState(() => TrafficAnalysisService.getInstance());
  
  // Используем ваш Mapbox токен
  const MAPBOX_TOKEN = 'pk.eyJ1IjoiaWNyeXB0b2ZyZWFrIiwiYSI6ImNtYnhieGE4cjFhcW8ya3B1NXRreThxZXIifQ.s32qHjkFoiS-Qauyqa6REg';

  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [dismissedNotifications, setDismissedNotifications] = useState<Set<string>>(new Set());

  const pushService = PushNotificationService.getInstance();
  const dangerZoneMonitor = DangerZoneMonitoringService.getInstance();

  // Загружаем данные об опасных зонах из Supabase через RPC функцию
  useEffect(() => {
    const fetchDangerZones = async () => {
      try {
        const { data: zones, error } = await supabase
          .from('barrios')
          .select('*')
          .eq('is_danger_zone', true);

        if (error) throw error;

        if (!zones || zones.length === 0) {
          if (process.env.NODE_ENV === 'development') {
            console.log('No danger zones found');
          }
          return;
        }

        // Преобразуем в GeoJSON
        const features = zones.map(zone => ({
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: zone.geometry.coordinates
          },
          properties: {
            id: zone.id,
            name: zone.name || `Zona de Riesgo #${zone.id}`,
            risk_level: zone.risk_level || 'medium'
          }
        }));

        const geoJson = {
          type: 'FeatureCollection',
          features
        };

        if (process.env.NODE_ENV === 'development') {
          console.log(`✅ Successfully loaded ${features.length} danger zones.`);
        }

        setDangerZonesData(geoJson as FeatureCollection);
      } catch (error) {
        ErrorLogger.logError('Error loading danger zones:', error);
      }
    };

    if (isDangerZonesVisible) {
      fetchDangerZones();
    }
  }, [isDangerZonesVisible]);

  // Загружаем профиль пользователя
  useEffect(() => {
    const loadUserProfile = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('username, avatar_url')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Error loading user profile:', error);
        } else {
          setUserProfile({ username: data?.username || null, avatar_url: data?.avatar_url || null });
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      }
    };

    loadUserProfile();
  }, [user]);

  // Загружаем friend requests для счетчика
  useEffect(() => {
    const loadFriendRequests = async () => {
      if (!user?.id) return;

      try {
        const userService = UserService.getInstance();
        const requests = await userService.getFriendRequests(user.id);
        setFriendRequests(requests);
      } catch (error) {
        console.error('Error loading friend requests:', error);
      }
    };

    loadFriendRequests();
    
    // Обновляем каждые 30 секунд для синхронизации
    const interval = setInterval(loadFriendRequests, 30000);
    
    return () => clearInterval(interval);
  }, [user?.id]);

  // Обработчик для получения уведомлений от SmartNotifications
  const handleNewNotifications = useCallback((newNotifications: SmartNotification[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('MainScreen: Received notifications from SmartNotifications:', newNotifications.length);
      console.log('MainScreen: Notifications details:', newNotifications);
    }

    setNotifications(prev => {
      // Обновляем или добавляем уведомления по id (уникальность)
      const notificationMap = new Map<string, SmartNotification>();
      // Сначала старые, чтобы сохранить порядок (старые могут быть удалены)
      prev.forEach(n => {
        if (!dismissedNotifications.has(n.id)) {
          notificationMap.set(n.id, n);
        }
      });
      // Затем новые (перезапишут старые с тем же id)
      newNotifications.forEach(n => {
        if (!dismissedNotifications.has(n.id)) {
          notificationMap.set(n.id, n);
        }
      });
      // Оставляем только последние 5 по времени (сортируем по timestamp)
      const sorted = Array.from(notificationMap.values())
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, 5);
      if (process.env.NODE_ENV === 'development') {
        console.log('MainScreen: Current notifications state after update:', sorted.length);
      }
      return sorted;
    });
  }, [dismissedNotifications]);
  
  // Инициализируем функцию перевода в push сервисе
  useEffect(() => {
    pushService.setTranslationFunction(t);
    trafficAnalysisService.setTranslationFunction(t);
    
    // Инициализируем push-сервис в мониторинге опасных зон
    dangerZoneMonitor.setPushService(pushService);
  }, [t, pushService, trafficAnalysisService, dangerZoneMonitor]);

  // Восстанавливаем push-уведомления и геолокацию при монтировании компонента
  useEffect(() => {
    const restoreState = async () => {
      // Если push-уведомления были включены, восстанавливаем их
      if (isTrafficAnalysisEnabled) {
        try {
          await requestNotificationPermission();
          await pushService.initialize();
        } catch (error) {
          console.error('Failed to restore push notifications:', error);
          toast({
            title: 'Ошибка восстановления Push',
            description: (error as Error).message,
            variant: 'destructive'
          });
        }
      }
    };
    
    restoreState();
  }, []);

  // Восстанавливаем геолокацию после загрузки состояния и инициализации карты
  useEffect(() => {
    if (map && isGeolocationEnabled && geolocateControlRef.current) {
      console.log('Восстанавливаем геолокацию...');
      setTimeout(() => {
        if (geolocateControlRef.current) {
          geolocateControlRef.current.trigger();
        }
      }, 1000);
    }
  }, [map, isGeolocationEnabled]);

  // Загружаем радиус из localStorage
  useEffect(() => {
    const savedRadius = localStorage.getItem('alertRadius');
    if (savedRadius) {
      setAlertRadius(parseInt(savedRadius));
    }
  }, []);

  // Управление вибрацией кнопки heatmap
  useEffect(() => {
    let vibrationTimer: NodeJS.Timeout;
    
    if (isHeatmapVisible) {
      // Включаем вибрацию при включении heatmap
      setIsVibrating(true);
      
      // Отключаем вибрацию через 5 секунд
      vibrationTimer = setTimeout(() => {
        setIsVibrating(false);
      }, 5000);
    } else {
      // Если heatmap выключен, сразу отключаем вибрацию
      setIsVibrating(false);
    }

    // Очищаем таймер при размонтировании или изменении состояния
    return () => {
      if (vibrationTimer) {
        clearTimeout(vibrationTimer);
      }
    };
  }, [isHeatmapVisible]);

  // Анализ трафика и отслеживание позиции пользователя
  useEffect(() => {
    if (!isTrafficAnalysisEnabled || !map || !userLocation) return;

    let positionWatcher: number;
    let analysisInterval: NodeJS.Timeout;

    const startTrafficAnalysis = () => {
      // Отслеживаем позицию пользователя
      if (navigator.geolocation) {
        positionWatcher = navigator.geolocation.watchPosition(
          (position) => {
            const newPosition = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };

            // Обновляем позицию в сервисе анализа трафика
            const movement = trafficAnalysisService.updateUserPosition(newPosition);
            
            if (movement) {
              if (process.env.NODE_ENV === 'development') {
                console.log(`🚗 Скорость: ${movement.speed.toFixed(1)} км/ч, Направление: ${movement.heading.toFixed(0)}°`);
              }
            }
          },
          (error) => {
            console.error('Ошибка отслеживания позиции:', error);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 5000
          }
        );
      }

      // Запускаем анализ трафика каждые 30 секунд
      analysisInterval = setInterval(async () => {
        if (trafficAnalysisService.isUserMoving()) {
          await trafficAnalysisService.analyzeTrafficAhead(map, alertRadius);
        }
      }, 30000);
    };

    startTrafficAnalysis();

    return () => {
      if (positionWatcher) {
        navigator.geolocation.clearWatch(positionWatcher);
      }
      if (analysisInterval) {
        clearInterval(analysisInterval);
      }
    };
  }, [isTrafficAnalysisEnabled, map, userLocation, alertRadius, trafficAnalysisService]);

  // Функция для вычисления расстояния между двумя точками
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371e3; // радиус Земли в метрах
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

  // Функция удалена - теперь используется хук useIncidents

  // Функция для определения цвета маркера по типу инцидента (от самых тяжелых к легким)
  const getIncidentMarkerColor = (type: string): string => {
    switch (type) {
      case 'assault': 
        return '#dc2626'; // Красный - самый тяжелый (нападение)
      case 'traffic_accident': 
        return '#b91c1c'; // Темно-красный - тяжелый (ДТП)
      case 'theft': 
        return '#ea580c'; // Оранжевый - средне-тяжелый (кража)
      case 'vandalism': 
        return '#d97706'; // Янтарный - средний (вандализм)
      case 'suspicious_activity': 
        return '#2563eb'; // Синий - легкий (подозрительная активность)
      case 'other': 
        return '#6b7280'; // Серый - самый легкий (прочее)
      default: 
        return '#6b7280'; // Серый по умолчанию
    }
  };

  const updateMapMarkers = (incidentsData: Incident[]) => {
    if (!map) return;

    // Удаляем существующие маркеры
    markers.forEach(marker => marker.remove());
    const newMarkers = new Map();

    // Фильтруем только активные инциденты для отображения на карте
    const activeIncidentsForMap = incidentsData.filter(incident => {
      const incidentWithCreatedAt = {
        ...incident,
        created_at: incident.created_at || incident.timestamp.toISOString()
      };
      
      // Проверяем, не истек ли срок действия инцидента
      const activeIncidents = filterActiveIncidents([incidentWithCreatedAt]);
      return activeIncidents.length > 0;
    });

    // Добавляем новые маркеры только для активных инцидентов
    activeIncidentsForMap.forEach((incident) => {
      const markerColor = getIncidentMarkerColor(incident.type);
      
      // Создаем простой HTML элемент для маркера без индикатора времени
      const markerElement = document.createElement('div');
      markerElement.innerHTML = `
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10" fill="${markerColor}"/>
          <path d="M12 8v4m0 4h.01" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
      markerElement.style.cursor = 'pointer';

      // Создаем минмалстичный popup без внешней рамки
      const popup = new mapboxgl.Popup({ 
        offset: 8,
        closeButton: false,
        closeOnClick: true,
        className: 'custom-popup'
      })
        .setHTML(`
          <div style="color: #333; padding: 8px; max-width: 130px; background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
            <p style="margin: 0 0 3px 0; font-size: 11px; line-height: 1.2;">${incident.title}</p>
                            <p style="margin: 0; font-size: 8px; color: #999;">⏰ ${formatDateTimeAMPM(new Date(incident.timestamp))}</p>
          </div>
        `);

      // Создаем маркер с popup
      const marker = new mapboxgl.Marker(markerElement)
        .setLngLat([incident.location.lng, incident.location.lat])
        .setPopup(popup)
        .addTo(map);

      newMarkers.set(incident.id, marker);
    });

    setMarkers(newMarkers);
  };

  useEffect(() => {
    if (!user) return;

    // Инициализируем сервис очистки истекших инцидентов
    const cleanupService = IncidentCleanupService.getInstance();
    cleanupService.startCleanup(30); // Проверка каждые 30 минут

    return () => {
      // Останавливаем сервис очистки при размонтировании
      cleanupService.stopCleanup();
    };
  }, [user]);

  useEffect(() => {
    if (map && incidents.length > 0) {
      updateMapMarkers(incidents);
    }
  }, [incidents, map]);

  // Функция реактивной проверки истекших инцидентов
  const checkExpiredIncidentsRealtime = () => {
    const now = new Date();
    const expiredIds = [];

    markers.forEach((marker, id) => {
      const incident = incidents.find(inc => inc.id === id);
      if (incident && isIncidentExpired(incident)) {
        marker.remove();
        expiredIds.push(id);
      }
    });

    if (expiredIds.length > 0) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🗑️ Удаляем ${expiredIds.length} истекших маркеров:`, expiredIds);
      }
      const newMarkers = new Map(markers);
      expiredIds.forEach(id => newMarkers.delete(id));
      setMarkers(newMarkers);
    }
  };

  // Запускаем проверку каждую минуту
  useEffect(() => {
    const interval = setInterval(() => {
      checkExpiredIncidentsRealtime();
      if (process.env.NODE_ENV === 'development') {
        console.log('⏰ Проверка истекших инцидентов - 1 минута');
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [markers, incidents]);

  // Обновляем heatmap при изменении инцидентов
  useEffect(() => {
    updateHeatmapData();
  }, [incidents, map, isHeatmapVisible]);

  // Закрываем легенду при клике вне ее
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isLegendOpen && !(event.target as Element).closest('.legend-container')) {
        setIsLegendOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isLegendOpen]);

  useEffect(() => {
    // Отключено автоматическое запрашивание push-уведомлений для диагностики
    // requestNotificationPermission();
    // pushService.initialize();
  }, []);

  useEffect(() => {
    initializeMapbox();
  }, []);

  const initializeMapbox = () => {
    if (!mapRef.current) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Добавляем CSS для скрытия стандартной рамки popup и элементов Mapbox
    const style = document.createElement('style');
    style.textContent = `
      .custom-popup .mapboxgl-popup-content {
        background: transparent !important;
        padding: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
      }
      .custom-popup .mapboxgl-popup-tip {
        display: none !important;
      }
      .mapboxgl-ctrl-logo, .mapboxgl-ctrl-attrib {
        display: none !important;
      }
      .mapboxgl-ctrl-geolocate,
      .mapboxgl-ctrl-zoom,
      .mapboxgl-ctrl-group,
      .mapboxgl-ctrl-top-left,
      .mapboxgl-ctrl-top-right,
      .mapboxgl-ctrl-bottom-left,
      .mapboxgl-ctrl-bottom-right {
        display: none !important;
      }
    `;
    document.head.appendChild(style);

    const newMap = new mapboxgl.Map({
      container: mapRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-66.8792, 10.4910],
      zoom: 15,
      pitch: 0,
      bearing: 0,
      attributionControl: false, // Отключаем контрол атрибуции
      preserveDrawingBuffer: true, // Сохраняем буфер рисования
      antialias: true, // Включаем сглаживание
      maxBounds: [
        [-67.5, 10.0], // Юго-западный угол
        [-66.2, 10.9]  // Северо-восточный угол
      ] // Ограничиваем перемещение картой в районе Каракаса
    });

    newMap.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const geolocateControl = new mapboxgl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    });

    geolocateControlRef.current = geolocateControl;
    newMap.addControl(geolocateControl, 'top-left');
    newMap.scrollZoom.disable();

    newMap.on('load', () => {
      setMap(newMap);
      
      // Дополнительная стабилизация после загрузки
      setTimeout(() => {
        newMap.resize();
        newMap.setCenter([-66.8792, 10.4910]);
        newMap.setZoom(15);
      }, 100);
    });

    // Добавляем обработчик для предотвращения нежелательных сдвигов
    newMap.on('moveend', () => {
      const currentCenter = newMap.getCenter();
      const currentZoom = newMap.getZoom();
      
      // Логируем для отладки
      if (process.env.NODE_ENV === 'development') {
        console.log('🗺️ Карта переместилась:', {
          center: [currentCenter.lng.toFixed(4), currentCenter.lat.toFixed(4)],
          zoom: currentZoom.toFixed(1)
        });
      }
    });

    geolocateControl.on('geolocate', (e) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Местоположение получено:', e.coords);
      }
      setUserLocation({ lat: e.coords.latitude, lng: e.coords.longitude });
      setGeolocationEnabled(true); // Сохраняем что геолокация активна
    });

    geolocateControl.on('error', (e) => {
      console.error('Ошибка геолокации:', e);
      // Не изменяем предпочтение пользователя автоматически
      // Можно показать toast, но не сбрасываем флаг
    });
  };

  const requestNotificationPermission = async () => {
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const fcmToken = await pushService.initialize();
          if (process.env.NODE_ENV === 'development') {
            console.log('Push registration success, token:', fcmToken);
          }
          await Preferences.set({ key: 'notificationsEnabled', value: 'true' });
        }
      } else {
        if (process.env.NODE_ENV === 'development') {
          console.log('Push notifications not available in browser');
        }
      }
    } catch (error) {
      ErrorLogger.error('Error requesting notification permission:', error);
    }
  };

  const getIncidentTypeColor = (type: string) => {
    switch (type) {
      case 'theft': return 'bg-warning';
      case 'assault': return 'bg-danger';
      case 'vandalism': return 'bg-orange-500';
      case 'suspicious': return 'bg-yellow-500';
      case 'traffic_accident': return 'bg-red-600';
      default: return 'bg-gray-500';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'border-danger text-danger';
      case 'medium': return 'border-warning text-warning';
      case 'low': return 'border-green-500 text-green-500';
      default: return 'border-gray-500 text-gray-500';
    }
  };

  // Функция для создания данных heatmap
  const createHeatmapData = (incidentsData: Incident[]) => {
    const activeIncidents = incidentsData.filter(incident => {
      const incidentWithCreatedAt = {
        ...incident,
        created_at: incident.created_at || incident.timestamp.toISOString()
      };
      const activeIncidents = filterActiveIncidents([incidentWithCreatedAt]);
      return activeIncidents.length > 0;
    });

    return {
      type: 'geojson' as const,
      data: {
        type: 'FeatureCollection' as const,
        features: activeIncidents.map(incident => ({
          type: 'Feature' as const,
          properties: {
            weight: incident.severity === 'high' ? 3 : incident.severity === 'medium' ? 2 : 1
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [incident.location.lng, incident.location.lat]
          }
        }))
      }
    };
  };

  // Функция для управления heatmap
  const toggleHeatmap = () => {
    if (!map) return;

    const newHeatmapState = !isHeatmapVisible;
    setHeatmapVisible(newHeatmapState);

    const historicalCircleLayerId = 'historical-circles';
    const historicalLabelLayerId = 'historical-labels';

    if (newHeatmapState) {
      // Add heatmap layer for active incidents
      if (!map.getSource('incidents-heatmap')) {
        map.addSource('incidents-heatmap', createHeatmapData(incidents));
      }

      if (!map.getLayer('incidents-heatmap-layer')) {
        map.addLayer({
          id: 'incidents-heatmap-layer',
          type: 'heatmap',
          source: 'incidents-heatmap',
          paint: {
            'heatmap-weight': ['get', 'weight'],
            'heatmap-intensity': 0.8,
            'heatmap-color': [
              'interpolate',
              ['linear'],
              ['heatmap-density'],
              0, 'transparent',
              0.2, '#3b82f6',
              0.4, '#10b981',
              0.6, '#f59e0b',
              0.8, '#ef4444',
              1, '#991b1b'
            ],
            'heatmap-radius': 30,
            'heatmap-opacity': 0.8
          }
        });
      }

      // Hide regular markers and historical circle markers
      markers.forEach(marker => marker.getElement().style.display = 'none');
      if (map.getLayer(historicalCircleLayerId)) map.setLayoutProperty(historicalCircleLayerId, 'visibility', 'none');
      if (map.getLayer(historicalLabelLayerId)) map.setLayoutProperty(historicalLabelLayerId, 'visibility', 'none');
    } else {
      // Remove active incidents heatmap layer
      if (map.getLayer('incidents-heatmap-layer')) {
        map.removeLayer('incidents-heatmap-layer');
      }
      if (map.getSource('incidents-heatmap')) {
          map.removeSource('incidents-heatmap');
      }

      // Show regular markers and historical circle markers (if they should be visible)
      markers.forEach(marker => marker.getElement().style.display = 'block');
      if (isHistoricalVisible && map.getLayer(historicalCircleLayerId)) map.setLayoutProperty(historicalCircleLayerId, 'visibility', 'visible');
      if (isHistoricalVisible && map.getLayer(historicalLabelLayerId)) map.setLayoutProperty(historicalLabelLayerId, 'visibility', 'visible');
    }
  };

  // Обновляем данные heatmap при изменении инцидентов
  const updateHeatmapData = () => {
    if (!map || !isHeatmapVisible) return;

    const source = map.getSource('incidents-heatmap') as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData(createHeatmapData(incidents).data);
    }
  };

  // Функция для переключения traffic layer
  const toggleTraffic = () => {
    if (!map) return;

    if (!isTrafficVisible) {
      map.setLayoutProperty('mapbox-traffic', 'visibility', 'visible');
      if (process.env.NODE_ENV === 'development') {
        console.log('Traffic layer показан');
      }
    } else {
      map.setLayoutProperty('mapbox-traffic', 'visibility', 'none');
      if (process.env.NODE_ENV === 'development') {
        console.log('Traffic layer скрыт');
      }
    }

    setTrafficVisible(!isTrafficVisible);
  };

  // Функция для переключения push-уведомлений о трафике
  const toggleTrafficPush = async () => {
    const newState = !isTrafficAnalysisEnabled;
    setTrafficAnalysisEnabled(newState);
    
    // Если включаем push-уведомления, инициализируем их
    if (newState) {
      try {
        await requestNotificationPermission();
        await pushService.initialize();
        
        toast({
          title: t('trafficPushEnabled'),
          description: t('trafficPushEnabledDesc'),
          duration: 3000,
        });
      } catch (error) {
        console.error('Error enabling push notifications:', error);
        await ErrorLogger.logError(error, 'MainScreen.toggleTrafficPush');
        
        // Не изменяем предпочтение пользователя автоматически
        toast({
          title: 'Ошибка',
          description: 'Не удалось включить push-уведомления',
          variant: 'destructive',
          duration: 3000,
        });
      }
    } else {
      toast({
        title: t('trafficPushDisabled'),
        description: t('trafficPushDisabledDesc'),
        duration: 3000,
      });
    }
  };

  // Обновленная функция фильтрации с учетом расстояния, времени и "мои инциденты"
  const filteredIncidents = incidents.filter(incident => {
    // Сначала фильтруем по времени - скрываем истекшие инциденты
    const incidentWithCreatedAt = {
      ...incident,
      created_at: incident.created_at || incident.timestamp.toISOString()
    };
    
    // Проверяем, не истек ли срок действия инцидента
    const activeIncidents = filterActiveIncidents([incidentWithCreatedAt]);
    if (activeIncidents.length === 0) return false;
    
    // Фильтр по типу и "мои инциденты"
    let typeMatch = false;
    if (selectedFilter === 'all') {
      typeMatch = true;
    } else if (selectedFilter === 'mine') {
      typeMatch = incident.user_id === user?.id;
    } else {
      typeMatch = incident.type === selectedFilter;
    }
    
    if (!typeMatch) return false;

    // Фильтр по расстоянию
    if (notificationFilter === 'nearby' && userLocation) {
      const distance = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        incident.location.lat,
        incident.location.lng
      );
      return distance <= alertRadius;
    }

    return true;
  });

  const handleIncidentClick = (incident: Incident) => {
    setSelectedIncident(incident);
    setIsDialogOpen(true);
  };

  const handleEditIncident = (incident: Incident) => {
    // Навигация к форме редактирования с передачей данных инцидента
    navigate('/report', { state: { editIncident: incident } });
  };

  const handleQuickDeleteIncident = async (incidentId: string, incidentUserId?: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation(); // Предотвращаем открытие диалога
    }

    if (!canDeleteIncident(incidentUserId)) {
      toast({
        title: 'Ошибка доступа',
        description: 'У вас нет прав для удаления этого инцидента',
        variant: 'destructive',
      });
      return;
    }

    if (window.confirm('Вы уверены, что хотите удалить этот инцидент?')) {
      try {
        // Архивируем инцидент вместо прямого удаления
        const { error } = await supabase.rpc('archive_and_delete_incident', {
          incident_id: incidentId,
        });

        if (error) {
          console.error('Error archiving incident:', error);
          toast({
            title: t('error'),
            description: t('errorDeletingIncident'),
            variant: 'destructive',
          });
          return;
        }

        toast({
          title: t('incidentDeleted'),
          description: t('incidentDeletedMessage'),
        });

        // Удаляем маркер с карты
        if (map && markers.has(incidentId)) {
          const marker = markers.get(incidentId);
          if (marker) {
            marker.remove();
          }
          const newMarkers = new Map(markers);
          newMarkers.delete(incidentId);
          setMarkers(newMarkers);
        }

        // Обновляем данные
        refetch();
        
      } catch (error) {
        console.error('Error archiving incident:', error);
        toast({
          title: 'Ошибка',
          description: 'Не удалось удалить инцидент',
          variant: 'destructive',
        });
      }
    }
  };

  const dismissNotification = (notificationId: string) => {
    setDismissedNotifications(prev => new Set(prev).add(notificationId));
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const flyToLocation = (lat: number, lng: number) => {
    if (map) {
      map.flyTo({
        center: [lng, lat],
        zoom: 16,
        duration: 2000
      });
    }
  };

  const handleRadiusChange = () => {
    const savedRadius = localStorage.getItem('alertRadius');
    if (savedRadius) {
      setAlertRadius(parseInt(savedRadius));
    }
  };

  const formatDistance = (meters: number) => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)} km`;
    }
    return `${meters} m`;
  };

  // Функции для управления выдвижной шторкой с framer-motion
  // Ref для anime.js анимации
  const sheetRef = useRef<HTMLDivElement>(null);
  const currentAnimeRef = useRef<any>(null);

  const toggleBottomSheet = () => {
    const newState = !isBottomSheetOpen;
    setIsBottomSheetOpen(newState);
    
    // Анимируем к нужной позиции с anime.js для максимальной плавности
    const targetY = newState ? 0 : 300;
    animateSheetToPosition(targetY);
  };

  // Функция для плавной анимации шторки с anime.js
  const animateSheetToPosition = (targetY: number, duration: number = 400) => {
    // Останавливаем предыдущую анимацию если она есть
    if (currentAnimeRef.current) {
      currentAnimeRef.current.pause();
    }

    const currentY = sheetY.get();
    const animationTarget = { y: currentY };
    
    currentAnimeRef.current = animate(animationTarget, {
      y: targetY,
      duration: duration,
      easing: 'easeOutCubic',
      update: () => {
        sheetY.set(animationTarget.y);
      },
      complete: () => {
        currentAnimeRef.current = null;
      }
    });
  };

  const handleSheetDrag = (event: any, info: PanInfo) => {
    // Останавливаем любую активную анимацию
    if (currentAnimeRef.current) {
      currentAnimeRef.current.pause();
      currentAnimeRef.current = null;
    }

    // Получаем текущую позицию Y относительно начального положения шторки
    const currentY = info.offset.y;
    
    // Ограничиваем движение в диапазоне [0, 300]
    const constrainedY = Math.max(0, Math.min(300, currentY));
    
    // Устанавливаем позицию шторки точно в соответствии с движением пальца
    sheetY.set(constrainedY);
    
    // НЕ обновляем состояние во время перетаскивания!
    // Это предотвращает резкие скачки и отскоки
    // Состояние будет обновлено только в handleSheetDragEnd
  };

  const handleSheetDragEnd = (event: any, info: PanInfo) => {
    const currentY = sheetY.get(); // Используем актуальную позицию из MotionValue
    const velocity = info.velocity.y;
    const dragDistance = Math.abs(info.offset.y);
    
    // Определяем конечную позицию на основе текущего положения и скорости
    let targetY: number;
    let animationDuration: number;
    
    // Требуем минимальное движение (30px) для смены состояния
    // Это предотвращает случайные переключения при малейшем касании
    if (dragDistance < 30) {
      // Слишком маленькое движение - возвращаем в текущее состояние
      targetY = isBottomSheetOpen ? 0 : 300;
      animationDuration = 200; // Быстрая анимация возврата
    } else {
      // Если скорость высокая (> 800), учитываем направление движения
      if (Math.abs(velocity) > 800) {
        targetY = velocity > 0 ? 300 : 0; // Вниз = закрыть, вверх = открыть
        // Быстрая анимация для жестов с высокой скоростью
        animationDuration = Math.max(200, 400 - Math.abs(velocity) * 0.1);
      } else {
        // Медленное движение - привязываем к ближайшей позиции
        targetY = currentY > 150 ? 300 : 0;
        // Стандартная анимация
        animationDuration = 350;
      }
    }
    
    // Обновляем состояние только если оно действительно изменилось
    const shouldOpen = targetY === 0;
    if (shouldOpen !== isBottomSheetOpen) {
      setIsBottomSheetOpen(shouldOpen);
    }
    
    // Плавно анимируем к целевой позиции с anime.js
    animateSheetToPosition(targetY, animationDuration);
  };

  // Обновляем размер карты при изменении состояния шторки
  useEffect(() => {
    if (map) {
      const timeoutId = setTimeout(() => {
        map.resize();
        // Дополнительно восстанавливаем центр карты если он сдвинулся
        const currentCenter = map.getCenter();
        const currentZoom = map.getZoom();
        
        // Если карта сильно сдвинулась от центра Каракаса, возвращаем её
        const caracasCenter = [-66.8792, 10.4910];
        const distance = Math.sqrt(
          Math.pow(currentCenter.lng - caracasCenter[0], 2) + 
          Math.pow(currentCenter.lat - caracasCenter[1], 2)
        );
        
        // Если карта сдвинулась более чем на 0.1 градуса и зум меньше 10
        if (distance > 0.1 && currentZoom < 10) {
          console.log('🗺️ Восстанавливаем центр карты');
          map.setCenter(caracasCenter);
          map.setZoom(15);
        }
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [map, isBottomSheetOpen]);

  // Добавляем эффект для корректного ресайза карты при переходах между экранами
  useEffect(() => {
    if (map) {
      const handleResize = () => {
        setTimeout(() => {
          map.resize();
          // Проверяем и восстанавливаем центр если необходимо
          const container = map.getContainer();
          const rect = container.getBoundingClientRect();
          
          // Если контейнер видимый, но размеры неправильные
          if (rect.width > 0 && rect.height > 0) {
            map.resize();
          }
        }, 150);
      };

      // Слушаем события изменения размера и видимости
      window.addEventListener('resize', handleResize);
      document.addEventListener('visibilitychange', handleResize);
      
      // Обработчик для intersection observer (когда элемент становится видимым)
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target === map.getContainer()) {
            handleResize();
          }
        });
      });
      
      observer.observe(map.getContainer());

      return () => {
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('visibilitychange', handleResize);
        observer.disconnect();
      };
    }
  }, [map]);

  // Отслеживание изменений состояний из контекста
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🎯 MainScreen: AppState changed:', {
        isTrafficAnalysisEnabled,
        isGeolocationEnabled,
        isTrafficVisible,
        isHeatmapVisible,
        userLocation
      });
    }
  }, [isTrafficAnalysisEnabled, isGeolocationEnabled, isTrafficVisible, isHeatmapVisible, userLocation]);

  // Отслеживание локальных состояний
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('📊 MainScreen: Local states changed:', {
        selectedFilter,
        isHistoricalVisible,
        isDangerZonesVisible,
        notificationFilter,
        alertRadius
      });
    }
  }, [selectedFilter, isHistoricalVisible, isDangerZonesVisible, notificationFilter, alertRadius]);

  // Перезагрузка инцидентов, когда приходим со страницы отчёта
  useEffect(() => {
    // @ts-ignore
    if (location.state?.refreshIncidents) {
      refetch();
      // Очищаем флаг, чтобы избежать повторов
      navigate('.', { replace: true, state: null });
    }
  }, [location.state, refetch, navigate]);

  // Функция переключения исторических маркеров
  const toggleHistorical = () => {
    setIsHistoricalVisible(prev => !prev);
  };

  // ВСТАВЬТЕ ЭТОТ БЛОК:
  // Функция для переключения видимости опасных зон
  const toggleDangerZones = () => {
    setIsDangerZonesVisible(prev => !prev);
  };

  // Эффект для управления слоем опасных зон на карте
  useEffect(() => {
    if (!map || !dangerZonesData) return;

    const sourceId = 'danger-zones-source';
    const fillLayerId = 'danger-zones-fill';
    const lineLayerId = 'danger-zones-line';

    const source = map.getSource(sourceId);

    // Убираем старый слой, если он есть, перед добавлением нового
    if (map.getLayer(fillLayerId)) map.removeLayer(fillLayerId);
    if (map.getLayer(lineLayerId)) map.removeLayer(lineLayerId);
    if (source) map.removeSource(sourceId);

    if (isDangerZonesVisible) {
        map.addSource(sourceId, {
          type: 'geojson',
          data: dangerZonesData,
        });

        map.addLayer({
          id: fillLayerId,
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': '#dc2626', // Красный цвет
            'fill-opacity': 0.3,
          },
        });

        map.addLayer({
          id: lineLayerId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': '#dc2626',
            'line-width': 1,
          },
        });
    }

  }, [map, isDangerZonesVisible, dangerZonesData]);
  // ...

  const updateHistoricalMarkers = useCallback((map: mapboxgl.Map, incidents: any[], t: (key: string) => string) => {
    const sourceId = 'historical-incidents';
    const circleLayerId = 'historical-circles';
    const labelLayerId = 'historical-labels';
    const geojsonData = createIncidentsGeoJSON(incidents, t);

    const source = map.getSource(sourceId);
    if (source) {
      (source as mapboxgl.GeoJSONSource).setData(geojsonData);
    } else {
      map.addSource(sourceId, { type: 'geojson', data: geojsonData });
    }

    if (!map.getLayer(circleLayerId)) {
      map.addLayer({
        id: circleLayerId,
        type: 'circle',
        source: sourceId,
        paint: {
          'circle-color': ['match', ['get', 'incident_type'], 'theft', '#FFC300', 'assault', '#FF5733', 'vandalism', '#C70039', 'suspicious', '#900C3F', 'traffic_accident', '#581845', '#AAAAAA'],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 1, 16, 8],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13, 0.7],
          'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13, 1],
        },
      });
    }

    if (!map.getLayer(labelLayerId)) {
      map.addLayer({
        id: labelLayerId,
        type: 'symbol',
        source: sourceId,
        layout: {
          'icon-image': 'historical-clock',
          'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.2, 16, 0.4],
          'icon-allow-overlap': true,
        },
        paint: {
          'icon-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 13, 1],
        },
      });
    }

    // Ensure layers are visible
    map.setLayoutProperty(circleLayerId, 'visibility', 'visible');
    map.setLayoutProperty(labelLayerId, 'visibility', 'visible');

  }, []);

  const clearHistoricalMarkers = useCallback((map: mapboxgl.Map) => {
    const layers = ['historical-circles', 'historical-labels'];
    const sources = ['historical-incidents'];
    
    layers.forEach(id => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    sources.forEach(id => {
      if (map.getSource(id)) map.removeSource(id);
    });
  }, []);

  const updateHistoricalHeatmap = useCallback((map: mapboxgl.Map, incidents: any[], visible: boolean) => {
    const sourceId = 'historical-heatmap-source';
    const layerId = 'historical-heatmap';
    
    if (!visible) {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
        return;
    }

    const geojsonData = createHistoricalHeatmapGeoJSON(incidents);
    const source = map.getSource(sourceId);
    if (source) {
      (source as mapboxgl.GeoJSONSource).setData(geojsonData);
    } else {
      map.addSource(sourceId, { type: 'geojson', data: geojsonData });
    }

    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        type: 'heatmap',
        source: sourceId,
        maxzoom: 15,
        paint: {
          'heatmap-weight': ['get', 'weight'],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 11, 1, 15, 3],
          'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(33,102,172,0)', 0.2, 'rgb(103,169,207)', 0.4, 'rgb(209,229,240)', 0.6, 'rgb(253,219,199)', 0.8, 'rgb(239,138,98)', 1, 'rgb(178,24,43)'],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 11, 15, 15, 20],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 0],
        },
      }, 'waterway-label');
    }
    
    map.setLayoutProperty(layerId, 'visibility', isHeatmapVisible ? 'visible' : 'none');
  }, [isHeatmapVisible]);

  useEffect(() => {
    if (map && historicalIncidents.length > 0) {
      if (isHistoricalVisible) {
        updateHistoricalMarkers(map, historicalIncidents, t);
        updateHistoricalHeatmap(map, historicalIncidents, true);
      } else {
        clearHistoricalMarkers(map);
        updateHistoricalHeatmap(map, historicalIncidents, false);
      }
    }
  }, [map, isHistoricalVisible, historicalIncidents, t, updateHistoricalMarkers, clearHistoricalMarkers, updateHistoricalHeatmap]);

  // Effect to handle historical marker clicks
  useEffect(() => {
    if (!map) return;

    const handleHistoricalClick = (e: mapboxgl.MapLayerMouseEvent) => {
      if (e.features && e.features.length > 0) {
        const feature = e.features[0];
        const properties = feature.properties as { title: string; incident_type: string; expired_at: string };
        const coordinates = (feature.geometry as any).coordinates.slice();
        
        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }

        // Get translated incident type
        const getTypeLabel = (type: string) => {
          switch (type) {
            case 'theft': return t('theft', 'Theft');
            case 'assault': return t('assault', 'Assault');
            case 'vandalism': return t('vandalism', 'Vandalism');
            case 'suspicious': return t('suspicious', 'Suspicious Activity');
            case 'traffic_accident': return t('traffic_accident', 'Traffic Accident');
            case 'other': return t('other', 'Other');
            default: return type;
          }
        };
        const typeLabel = getTypeLabel(properties.incident_type);
        
        // Format date in a more readable way
        const date = new Date(properties.expired_at);
        const formattedDate = !isNaN(date.getTime())
          ? date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'N/A';

        // Get translated labels with fallback for Russian
        const typeLabelText = language === 'ru' ? 'Тип' : 'Type';
        const dateLabelText = language === 'ru' ? 'Дата' : 'Date';

        const content = `
          <h3>${properties.title}</h3>
          <p><strong>${typeLabelText}:</strong> ${typeLabel}</p>
          <p><strong>${dateLabelText}:</strong> ${formattedDate}</p>
        `;

        new mapboxgl.Popup({ className: 'historical-popup' })
          .setLngLat(coordinates)
          .setHTML(content)
          .addTo(map);
      }
    };

    const layerId = 'historical-circles';
    const onMouseEnter = () => { if(map) map.getCanvas().style.cursor = 'pointer'; };
    const onMouseLeave = () => { if(map) map.getCanvas().style.cursor = ''; };

    map.on('click', layerId, handleHistoricalClick);
    map.on('mouseenter', layerId, onMouseEnter);
    map.on('mouseleave', layerId, onMouseLeave);

    return () => {
      map.off('click', layerId, handleHistoricalClick);
      map.off('mouseenter', layerId, onMouseEnter);
      map.off('mouseleave', layerId, onMouseLeave);
    };
  }, [map, t, language, formatDateTimeAMPM]); // Добавляем language в зависимости

  // Загружаем переводы для попапа
  useEffect(() => {
    // This is just to ensure our keys are available for translation
    t('Type');
    t('dateLabel');
  }, [t]);

  // Запускаем мониторинг опасных зон при получении геолокации
  useEffect(() => {
    if (userLocation && isGeolocationEnabled) {
      // Проверяем что координаты пользователя существуют
      if (typeof userLocation.lat === 'number' && typeof userLocation.lng === 'number') {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔍 Запускаем мониторинг опасных зон для позиции:', userLocation);
        }
        dangerZoneMonitor.updateUserLocation(userLocation);
        dangerZoneMonitor.startMonitoring(userLocation);
      } else {
        console.warn('⚠️ Cannot start monitoring: UserLocation has invalid coordinates:', userLocation);
      }
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log('⏹️ Останавливаем мониторинг опасных зон');
      }
      dangerZoneMonitor.stopMonitoring();
    }
  }, [userLocation]);

  const [wasGeolocationActive, setWasGeolocationActive] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [geoState, setGeoState] = useState<'inactive' | 'searching' | 'active' | 'error'>('inactive');

  useEffect(() => {
    if (isGeolocationEnabled) {
      setWasGeolocationActive(true);
    } else if (wasGeolocationActive) {
      // Геолокация была активна и теперь выключена — сбрасываем всё
      setWasGeolocationActive(false);
    }
  }, [isGeolocationEnabled, wasGeolocationActive]);

  // Подписываемся на все ключевые события Mapbox GeolocateControl для синхронизации
  useEffect(() => {
    if (!geolocateControlRef.current) return;
    const control = geolocateControlRef.current;

    const updateState = () => {
      // Внутренний watchState Mapbox: OFF, WAITING_ACTIVE, ACTIVE_LOCK, BACKGROUND
      const state = control._watchState;
      if (geoError) {
        setGeoState('error');
      } else if (state === 'OFF') {
        setGeoState('inactive');
      } else if (state === 'WAITING_ACTIVE') {
        setGeoState('searching');
      } else if (state === 'ACTIVE_LOCK' || state === 'BACKGROUND') {
        setGeoState('active');
      } else {
        setGeoState('inactive');
      }
    };

    // События Mapbox
    const handleTrackStart = () => {
      setGeoError(false);
      updateState();
    };
    const handleTrackEnd = () => {
      setWasGeolocationActive(false);
      updateState();
    };
    const handleGeolocate = () => {
      setWasGeolocationActive(true);
      setGeoError(false);
      updateState();
    };
    const handleError = () => {
      setWasGeolocationActive(false);
      setGeoError(true);
      setGeoState('error');
    };

    control.on('trackuserlocationstart', handleTrackStart);
    control.on('trackuserlocationend', handleTrackEnd);
    control.on('geolocate', handleGeolocate);
    control.on('error', handleError);

    // Синхронизация при монтировании
    updateState();

    return () => {
      control.off('trackuserlocationstart', handleTrackStart);
      control.off('trackuserlocationend', handleTrackEnd);
      control.off('geolocate', handleGeolocate);
      control.off('error', handleError);
    };
  }, [geolocateControlRef.current, geoError]);

  // Toggle-логика для onClick кастомной кнопки
  const handleCustomGeolocateClick = () => {
    const control = geolocateControlRef.current;
    if (!control) {
      alert('Mapbox GeolocateControl не инициализирован!');
      return;
    }
    control.trigger();
  };

  // Скрываем стандартные элементы управления Mapbox
  useEffect(() => {
    if (!map) return;

    // Функция для скрытия кнопки геолокации
    const hideGeolocate = () => {
      const el = document.querySelector('.mapboxgl-ctrl-geolocate');
      if (el) el.style.display = 'none';
    };

    // Скрыть сразу
    hideGeolocate();

    // MutationObserver для отслеживания появления кнопки
    const observer = new MutationObserver(() => {
      hideGeolocate();
    });

    // Следим за изменениями внутри контейнера карты
    const mapContainer = map.getContainer();
    observer.observe(mapContainer, { childList: true, subtree: true });

    // На всякий случай — повторно скрыть через 1 и 2 секунды
    const t1 = setTimeout(hideGeolocate, 1000);
    const t2 = setTimeout(hideGeolocate, 2000);

    return () => {
      observer.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;

    // Функция для скрытия zoom-контролов
    const hideZoom = () => {
      const el = document.querySelector('.mapboxgl-ctrl-zoom');
      if (el) el.style.display = 'none';
    };

    // Скрыть сразу
    hideZoom();

    // MutationObserver для отслеживания появления zoom-контролов
    const observer = new MutationObserver(() => {
      hideZoom();
    });

    const mapContainer = map.getContainer();
    observer.observe(mapContainer, { childList: true, subtree: true });

    // На всякий случай — повторно скрыть через 1 и 2 секунды
    const t1 = setTimeout(hideZoom, 1000);
    const t2 = setTimeout(hideZoom, 2000);

    return () => {
      observer.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [map]);

  // Восстанавливаем разрешения при монтировании компонента
  useEffect(() => {
    restorePermissions();
  }, []);

  // Запускаем мониторинг опасных зон при получении местоположения
  useEffect(() => {
    if (userLocation && isGeolocationEnabled) {
      // Проверяем что координаты пользователя существуют
      if (typeof userLocation.lat === 'number' && typeof userLocation.lng === 'number') {
        console.log('🔍 Запускаем мониторинг опасных зон для позиции:', userLocation);
        dangerZoneMonitor.startMonitoring(userLocation);
        
        // Обновляем позицию в мониторинге при изменении местоположения
        dangerZoneMonitor.updateUserLocation(userLocation);
      } else {
        console.warn('⚠️ Cannot start monitoring: UserLocation has invalid coordinates:', userLocation);
      }
    } else {
      console.log('⏹️ Останавливаем мониторинг опасных зон');
      dangerZoneMonitor.stopMonitoring();
    }
  }, [userLocation, isGeolocationEnabled, dangerZoneMonitor]);

  // Функция для восстановления разрешений
  const restorePermissions = async () => {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('Восстанавливаем геолокацию...');
      }

      // Проверяем разрешение на геолокацию
      const { value: locationEnabled } = await Preferences.get({ key: 'locationEnabled' });
      if (locationEnabled === 'true') {
        setGeolocationEnabled(true);
        // Запрашиваем текущую позицию
        const position = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
        
        if (position) {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        }
      }

      // Проверяем разрешение на уведомления
      const { value: notificationsEnabled } = await Preferences.get({ key: 'notificationsEnabled' });
      if (notificationsEnabled === 'true') {
        await PushNotificationService.getInstance().initialize();
      }

      // Проверяем разрешение на анализ трафика
      const { value: trafficEnabled } = await Preferences.get({ key: 'trafficEnabled' });
      if (trafficEnabled === 'true') {
        setTrafficAnalysisEnabled(true);
      }
    } catch (error) {
      ErrorLogger.logError('Error restoring permissions:', error);
    }
  };

  useEffect(() => {
    const initPushNotifications = async () => {
      if (await requestNotificationPermission()) {
        const token = await getFCMToken();
        if (token) await uploadFCMTokenToSupabase(token);
      }
    };
    initPushNotifications();

    // Setup foreground handler
    const unsubscribe = setupForegroundHandler((message) => {
      // Parse message and show local notification
      const title = message.notification?.title || 'Notification';
      const body = message.notification?.body || '';
      toast({ title, description: body, variant: 'default' });
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !isGeolocationEnabled || Capacitor.getPlatform() !== 'android') return;

    startBackgroundTracking();

    return () => {
      stopBackgroundTracking();
    };
  }, [user, isGeolocationEnabled]);

  useEffect(() => {
    // Убираем автоматическую инициализацию push уведомлений
    // Теперь они инициализируются только при явном разрешении пользователя
    
    // Setup foreground handler only if notifications are already enabled
    const notificationStatus = localStorage.getItem(getUserKey('notification_permission_status'));
    if (notificationStatus === 'granted') {
      const setupHandler = async () => {
        const unsubscribe = setupForegroundHandler((message) => {
          // Parse message and show local notification
          const title = message.notification?.title || 'Notification';
          const body = message.notification?.body || '';
          toast({ title, description: body, variant: 'default' });
        });
        return unsubscribe;
      };
      
      setupHandler();
    }
  }, []);

  // Восстановление карты при возврате на экран
  useEffect(() => {
    if (map) {
      const restoreMapOnReturn = () => {
        setTimeout(() => {
          console.log('🔄 Восстанавливаем карту при возврате на MainScreen');
          map.resize();
          
          // Если пользователь не имеет активной геолокации, центрируем на Каракасе
          if (!userLocation || !isGeolocationEnabled) {
            map.setCenter([-66.8792, 10.4910]);
            map.setZoom(15);
          } else {
            // Если есть геолокация, центрируем на пользователе
            map.setCenter([userLocation.lng, userLocation.lat]);
            map.setZoom(16);
          }
        }, 200);
      };

      // Вызываем восстановление карты при монтировании компонента
      restoreMapOnReturn();
    }
  }, []); // Запускаем только при первом монтировании

  // Отдельный эффект для восстановления при изменении роута
  useEffect(() => {
    if (map && location.pathname === '/') {
      setTimeout(() => {
        console.log('🗺️ Восстанавливаем карту после перехода на главный экран');
        map.resize();
      }, 100);
    }
  }, [location.pathname, map]);

  // Функция для принудительного центрирования карты
  const recenterMap = useCallback(() => {
    if (!map) return;
    
    const caracasCenter: [number, number] = [-66.8792, 10.4910];
    
    // Проверяем, нужно ли центрировать на пользователе или на Каракасе
    if (userLocation && isGeolocationEnabled) {
      console.log('🎯 Центрируем карту на пользователе:', userLocation);
      map.flyTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 16,
        duration: 1000,
        essential: true
      });
    } else {
      console.log('🏙️ Центрируем карту на Каракасе');
      map.flyTo({
        center: caracasCenter,
        zoom: 15,
        duration: 1000,
        essential: true
      });
    }
  }, [map, userLocation, isGeolocationEnabled]);

  // Принудительная стабилизация карты при переходах
  useEffect(() => {
    if (map) {
      const stabilizeMap = () => {
        map.resize();
        recenterMap();
      };

      // Стабилизируем карту при любых изменениях видимости
      const handleVisibilityChange = () => {
        if (!document.hidden && map.getContainer().offsetWidth > 0) {
          setTimeout(stabilizeMap, 100);
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [map, recenterMap]);

  return (
    <div className="min-h-screen relative overflow-hidden">

      {/* Mapbox карта - полная высота экрана */}
      <div 
        className="relative map-container"
        style={{ 
          height: '100vh'
        }}
      >
        <div 
          ref={mapRef}
          className="w-full h-full"
          style={{ minHeight: '256px' }}
        />
        
        {/* Кнопки управления */}
        <div className="absolute left-3 bottom-[50vh] z-10 legend-container flex flex-col space-y-2">
          {/* Кнопка геолокации */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCustomGeolocateClick}
            className={`map-control-button p-3 rounded-lg shadow-md flex items-center justify-center
              ${geoState === 'searching' ? 'bg-blue-600/30 animate-blink' : geoState === 'active' ? 'bg-blue-600/30' : 'bg-neutral-800'}
            `}
            style={{ position: 'relative', zIndex: 10000 }}
          >
            <span
              className={
                geoState === 'error'
                  ? 'text-red-400 animate-shake'
                  : geoState === 'active' || geoState === 'searching'
                  ? 'text-blue-400'
                  : 'text-white'
              }
            >
              <Target className="w-5 h-5" />
            </span>
          </Button>
          {/* Остальные кнопки блока */}
            <Button
              variant="ghost"
              size="lg"
              onClick={() => setIsLegendOpen(!isLegendOpen)}
            className="map-control-button p-2 rounded-lg shadow-md"
            >
            <Info className="w-5 h-5" />
            </Button>
            <Button
              variant={isHistoricalVisible ? "default" : "ghost"}
              size="sm"
              onClick={toggleHistorical}
              className={`p-2 rounded-lg shadow-md ${isHistoricalVisible ? "bg-purple-600/30 hover:bg-purple-700/30 text-white" : "map-control-button"}`}
            >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
                <g clipPath="url(#clip0_4418_3876)">
                  <path d="M15.7099 15.1798L12.6099 13.3298C12.0699 13.0098 11.6299 12.2398 11.6299 11.6098V7.50977" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 6C2.75 7.67 2 9.75 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2C10.57 2 9.2 2.3 7.97 2.85" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <defs>
                  <clipPath id="clip0_4418_3876">
                    <rect width="24" height="24" fill="white"/>
                  </clipPath>
                </defs>
              </svg>
            </Button>
            <Button
              variant={isDangerZonesVisible ? "default" : "ghost"}
              size="sm"
              onClick={toggleDangerZones}
              className={`p-2 rounded-lg shadow-md ${isDangerZonesVisible ? "bg-red-600/30 hover:bg-red-700/30 text-white" : "map-control-button"}`}
            >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M10.083 2.917a1.5 1.5 0 0 1 1.834 0l6.25 4.375a1.5 1.5 0 0 1 .833 1.34V18a1.5 1.5 0 0 1-1.5 1.5H5.5a1.5 1.5 0 0 1-1.5-1.5V8.632a1.5 1.5 0 0 1 .833-1.34l6.25-4.375Zm2.112 5.395a.75.75 0 0 1-.31.79l-4.25 2.969a.75.75 0 1 1-.864-1.226l4.25-2.969a.75.75 0 0 1 1.174.437Z" clipRule="evenodd" />
              </svg>
            </Button>
          {/* Легенда */}
          {isLegendOpen && (
            <div className="absolute left-full ml-2 bottom-0 incident-types-menu p-2 shadow-lg min-w-36 animate-in slide-in-from-left-2 duration-200">
              <div className="mb-1 font-semibold text-center border-b border-gray-200/10 pb-1" style={{ fontSize: '10px' }}>
                {t('incidentTypes')}
              </div>
              <div className="space-y-1">
                <div className="flex items-center space-x-1 incident-type-item">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#dc2626' }}></div>
                  <span style={{ fontSize: '10px' }}>{t('assault')}</span>
                </div>
                <div className="flex items-center space-x-1 incident-type-item">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#b91c1c' }}></div>
                  <span style={{ fontSize: '10px' }}>{t('traffic_accident')}</span>
                </div>
                <div className="flex items-center space-x-1 incident-type-item">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#ea580c' }}></div>
                  <span style={{ fontSize: '10px' }}>{t('theft')}</span>
                </div>
                <div className="flex items-center space-x-1 incident-type-item">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#d97706' }}></div>
                  <span style={{ fontSize: '10px' }}>{t('vandalism')}</span>
                </div>
                <div className="flex items-center space-x-1 incident-type-item">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#2563eb' }}></div>
                  <span style={{ fontSize: '10px' }}>{t('suspicious')}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Плавающий бокс с username и переключателем языков — только на главном экране */}
        {location.pathname === '/main' && (
          <div className="absolute top-4 right-4 z-20">
            <div className="bg-gradient-to-r from-[#1e2327cc] via-[#1e2327b3] to-[#1e2327cc] opacity-90 backdrop-blur-sm border border-slate-600/50 rounded-xl p-3 shadow-lg hover:shadow-xl transition-all duration-300 hover:glow-effect sm:p-2 sm:rounded-lg">
              <div className="flex items-center space-x-3 sm:space-x-2">
                {/* Chat/Notifications Box */}
                <ChatNotificationBox 
                  unreadCount={notificationStats.unread}
                  onNotificationClick={(notification) => {
                    // TODO: Реализовать навигацию к соответствующему контенту
                    console.log('Notification clicked:', notification);
                  }}
                />
                
                {/* User Menu Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsUserMenuOpen(true)}
                  className="relative h-8 w-8 p-0 hover:bg-white/10 rounded-full transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                    <g clipPath="url(#clip0_3111_32737)">
                      <path d="M18 18.86H17.24C16.44 18.86 15.68 19.17 15.12 19.73L13.41 21.42C12.63 22.19 11.36 22.19 10.58 21.42L8.87 19.73C8.31 19.17 7.54 18.86 6.75 18.86H6C4.34 18.86 3 17.53 3 15.89V4.97C3 3.33 4.34 2 6 2H18C19.66 2 21 3.33 21 4.97V15.88C21 17.52 19.66 18.86 18 18.86Z" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M12.0701 8.9498C12.0301 8.9498 11.97 8.9498 11.92 8.9498C10.87 8.9098 10.04 8.0598 10.04 6.9998C10.04 5.9198 10.9101 5.0498 11.9901 5.0498C13.0701 5.0498 13.9401 5.9298 13.9401 6.9998C13.9501 8.0598 13.1201 8.9198 12.0701 8.9498Z" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M9.24994 11.96C7.91994 12.85 7.91994 14.3 9.24994 15.19C10.7599 16.2 13.2399 16.2 14.7499 15.19C16.0799 14.3 16.0799 12.85 14.7499 11.96C13.2399 10.96 10.7699 10.96 9.24994 11.96Z" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                    <defs>
                      <clipPath id="clip0_3111_32737">
                        <rect width="24" height="24" fill="white"/>
                      </clipPath>
                    </defs>
                  </svg>
                  
                  {/* Badge with friend requests count */}
                  {friendRequests.length > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs flex items-center justify-center rounded-full bg-[#f3533b] text-white border-2 border-white"
                    >
                      {friendRequests.length > 99 ? '99+' : friendRequests.length}
                    </Badge>
                  )}
                </Button>
                
                {/* Вертикальная разделительная линия */}
                <span className="h-8 w-px bg-white/60 mx-2" style={{minWidth: '1px'}}></span>
                {/* Аватарка пользователя */}
                <span className="flex items-center justify-center w-8 h-8 rounded-full overflow-hidden bg-gray-700 border border-gray-600">
                  {userProfile.avatar_url ? (
                    <img src={userProfile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-sm font-bold">{userProfile.username ? userProfile.username.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </span>
                {/* Username — всегда видим */}
                <span className="text-white text-sm sm:text-xs font-medium ml-2">{userProfile.username ? `@${userProfile.username}` : 'Аноним'}</span>
                {/* Вертикальная разделительная линия между username и языковым переключателем */}
                <span className="h-8 w-px bg-white/60 mx-2 hidden sm:inline-block" style={{minWidth: '1px'}}></span>
                {/* Переключатель языков */}
                <div className="flex items-center">
                  <LanguageToggle />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Выдвижная шторка с framer-motion */}
            <motion.div 
        ref={sheetRef}
        className="fixed bottom-0 left-0 right-0 bg-card/90 backdrop-blur-sm border-t border-border z-10 rounded-t-3xl shadow-2xl"
        style={{
          height: `${SHEET_HEIGHT_EXPANDED}vh`,
          y: sheetY
        }}
        initial={{ y: 0 }}
        animate={{ y: isBottomSheetOpen ? 0 : 300 }}
        transition={{ 
          type: "spring", 
          damping: 30,     // Увеличиваем демпфирование для более плавного движения
          stiffness: 200,  // Увеличиваем жесткость для более отзывчивого движения
          mass: 1,         // Стандартная масса для естественного движения
          velocity: 0,     // Начальная скорость 0 для предотвращения резких движений
          restDelta: 0.01  // Уменьшаем порог остановки для более точного позиционирования
        }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 300 }}
        dragElastic={0}      // Полностью убираем эластичность для точного следования
        dragMomentum={false} // Отключаем momentum для полного контроля
        dragTransition={{    // Настройки для плавного перетаскивания
          bounceStiffness: 300,
          bounceDamping: 40,
          power: 0.3,
          timeConstant: 200
        }}
        onDrag={handleSheetDrag}
        onDragEnd={handleSheetDragEnd}
      >
        {/* Drag Handle */}
        <div className="w-full py-4 cursor-grab active:cursor-grabbing rounded-t-3xl flex justify-center items-center">
          <motion.div 
            className="transform -rotate-45 drag-handle-icon"
            whileHover={{ scale: 1.1, rotate: -50 }}
            whileTap={{ scale: 0.9 }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <g clipPath="url(#clip0_4418_4043)">
                <path d="M19.72 14.9004C18.44 16.3404 16.57 17.2504 14.5 17.2504H3.5" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M9.5 3.25H14.5C18.35 3.25 21.5 6.4 21.5 10.25" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3.16992 6.75H13.8099C15.8399 6.75 17.4999 8.41 17.4999 10.44C17.4999 12.47 15.8399 14.13 13.8099 14.13H7.99994" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8.5 10.75H5.5" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M6.5 20.75H2.5" stroke="#fff" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <defs>
                <clipPath id="clip0_4418_4043">
                  <rect width="24" height="24" fill="white"/>
                </clipPath>
              </defs>
            </svg>
          </motion.div>
        </div>

        {/* Содержимое шторки */}
        <div className="px-4 py-2 overflow-y-auto smooth-scroll" style={{ height: 'calc(100% - 32px)' }}>
      {/* Фильтр уведомлений */}
          <div className="border-b border-border/30 pb-4 mb-4 bg-white/5 rounded-2xl p-4 -mx-4 mx-4">
        <div className="flex flex-col space-y-2">
              <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-white/70" />
            <span className="text-sm text-white/70">{t('filterAlerts')}:</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleBottomSheet}
                  className="text-white/70 hover:text-white p-1"
                >
                  {isBottomSheetOpen ? 
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path fillRule="evenodd" d="M11.47 7.72a.75.75 0 0 1 1.06 0l7.5 7.5a.75.75 0 1 1-1.06 1.06L12 9.31l-6.97 6.97a.75.75 0 0 1-1.06-1.06l7.5-7.5Z" clipRule="evenodd" />
                    </svg>
                    :
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <path fillRule="evenodd" d="M12.53 16.28a.75.75 0 0 1-1.06 0l-7.5-7.5a.75.75 0 0 1 1.06-1.06L12 14.69l6.97-6.97a.75.75 0 1 1 1.06 1.06l-7.5 7.5Z" clipRule="evenodd" />
                    </svg>
                  }
                </Button>
          </div>
          <div className="flex flex-col space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={notificationFilter === 'all' ? "default" : "outline"}
                size="sm"
                onClick={() => setNotificationFilter('all')}
                className={notificationFilter === 'all' ? 
                  "bg-[#4fcbe9] hover:bg-[#4fcbe9]/90 text-white text-xs h-7 flex-shrink-0" : 
                  "border-border text-gray-400 hover:text-white text-xs h-7 flex-shrink-0"
                }
              >
                {t('allAlerts')}
              </Button>
              <Button
                variant={notificationFilter === 'nearby' ? "default" : "outline"}
                size="sm"
                onClick={() => setNotificationFilter('nearby')}
                className={notificationFilter === 'nearby' ? 
                  "bg-[#4fcbe9] hover:bg-[#4fcbe9]/90 text-white text-xs h-7 flex-shrink-0" : 
                  "border-border text-gray-400 hover:text-white text-xs h-7 flex-shrink-0"
                }
              >
                {t('nearbyAlerts')} ({formatDistance(alertRadius)})
              </Button>
              <Button
                variant={isHeatmapVisible ? "default" : "outline"}
                size="sm"
                onClick={toggleHeatmap}
                className={`${isHeatmapVisible ? 
                  "bg-orange-600/30 hover:bg-orange-700/30 text-white" : 
                  "border-border text-gray-400 hover:text-white"
                } text-xs h-7 flex-shrink-0 transition-all duration-200 ${isVibrating ? "animate-pulse" : ""}`}
                style={{
                  animation: isVibrating ? 'vibrate 0.3s infinite linear' : 'none'
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 mr-1">
                  <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.742 9.742 0 0 0-3.539 6.176 7.547 7.547 0 0 1-1.705-1.715.75.75 0 0 0-1.152-.082A9 9 0 1 0 15.68 4.534a7.46 7.46 0 0 1-2.717-2.248ZM15.75 14.25a3.75 3.75 0 1 1-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 0 1 1.925-3.546 3.75 3.75 0 0 1 3.255 3.718Z" clipRule="evenodd" />
                </svg>
                {t('heatmap')}
              </Button>
              <Button
                variant={isTrafficVisible ? "default" : "outline"}
                size="sm"
                onClick={toggleTraffic}
                className={`${isTrafficVisible ? 
                  "bg-blue-600 hover:bg-blue-700 text-white text-xs h-7 flex-shrink-0" : 
                  "border-border text-gray-400 hover:text-white text-xs h-7 flex-shrink-0"
                } ${isTrafficAnimating ? "traffic-light-animation" : ""}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 mr-1">
                  <path d="M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z" />
                </svg>
                {t('traffic')}
              </Button>
              <Button
                variant={isTrafficAnalysisEnabled ? "default" : "outline"}
                size="sm"
                onClick={toggleTrafficPush}
                className={isTrafficAnalysisEnabled ? 
                  "bg-blue-600 hover:bg-blue-700 text-white text-xs h-7 flex-shrink-0" : 
                  "border-border text-gray-400 hover:text-white text-xs h-7 flex-shrink-0"
                }
                title={isTrafficAnalysisEnabled ? "Отключить уведомления о пробках" : "Включить уведомления о пробках"}
              >
                {isTrafficAnalysisEnabled ? (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 mr-1">
                    <path d="M5.85 3.5a.75.75 0 0 0-1.117-1 9.719 9.719 0 0 0-2.348 4.876.75.75 0 0 0 1.479.248A8.219 8.219 0 0 1 5.85 3.5ZM19.267 2.5a.75.75 0 1 0-1.118 1 8.22 8.22 0 0 1 1.987 4.124.75.75 0 0 0 1.48-.248A9.72 9.72 0 0 0 19.266 2.5Z" />
                    <path fillRule="evenodd" d="M12 2.25A6.75 6.75 0 0 0 5.25 9v.75a8.217 8.217 0 0 1-2.119 5.52.75.75 0 0 0 .298 1.206c1.544.57 3.16.99 4.831 1.243a3.75 3.75 0 1 0 7.48 0 24.583 24.583 0 0 0 4.83-1.244.75.75 0 0 0 .298-1.205 8.217 8.217 0 0 1-2.118-5.52V9A6.75 6.75 0 0 0 12 2.25ZM9.75 18c0-.034 0-.067.002-.1a25.05 25.05 0 0 0 4.496 0l.002.1a2.25 2.25 0 1 1-4.5 0Z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 mr-1">
                    <path d="M3.53 2.47a.75.75 0 0 0-1.06 1.06l18 18a.75.75 0 1 0 1.06-1.06l-18-18ZM20.57 16.476c-.223.082-.448.161-.674.238L7.319 4.137A6.75 6.75 0 0 1 18.75 9v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 0 1-.297 1.206Z" />
                    <path fillRule="evenodd" d="M5.25 9c0-.184.007-.366.022-.546l10.384 10.384a3.751 3.751 0 0 1-7.396-1.119 24.585 24.585 0 0 1-4.831-1.244.75.75 0 0 1-.298-1.205A8.217 8.217 0 0 0 5.25 9.75V9Zm4.502 8.9a2.25 2.25 0 1 0 4.496 0 25.057 25.057 0 0 1-4.496 0Z" clipRule="evenodd" />
                  </svg>
                )}
                Push
              </Button>
              <Button
                variant={isHistoricalVisible ? "default" : "outline"}
                size="sm"
                onClick={toggleHistorical}
                className={isHistoricalVisible ? 
                  "bg-purple-600/30 hover:bg-purple-700/30 text-white text-xs h-7 flex-shrink-0" : 
                  "border-border text-gray-400 hover:text-white text-xs h-7 flex-shrink-0"
                }
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" className="w-4 h-4 mr-1">
                  <g clipPath="url(#clip0_4418_3876)">
                    <path d="M15.7099 15.1798L12.6099 13.3298C12.0699 13.0098 11.6299 12.2398 11.6299 11.6098V7.50977" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M4 6C2.75 7.67 2 9.75 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2C10.57 2 9.2 2.3 7.97 2.85" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                  <defs>
                    <clipPath id="clip0_4418_3876">
                      <rect width="24" height="24" fill="white"/>
                    </clipPath>
                  </defs>
                </svg>
                {t('History')}
              </Button>
            </div>
            <motion.div
              onClick={() => setIsRadiusDialogOpen(true)}
              className="text-white/70 hover:text-white text-xs h-7 w-full sm:w-auto flex items-center justify-center cursor-pointer rounded-lg px-3 py-1 transition-colors duration-200"
              layout
              initial={{ borderRadius: '8px' }}
              whileHover={{ 
                scale: 1.05,
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '12px'
              }}
              whileTap={{ 
                scale: 0.95,
                backgroundColor: 'rgba(255, 255, 255, 0.05)'
              }}
              transition={{
                type: "spring",
                damping: 20,
                stiffness: 300
              }}
            >
              <Target className="w-3 h-3 mr-1" />
              {t('radiusSettings')}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Улучшенные уведомления */}
      <EnhancedNotifications 
        notifications={notifications.filter(n => !dismissedNotifications.has(n.id))}
        onDismiss={dismissNotification}
        onNotificationClick={flyToLocation}
      />

      {/* Фильтры инцидентов */}
      <div className="p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-medium text-white/70">{t('filters')}</h3>
        </div>
        <div className="flex space-x-2 overflow-x-auto">
          {[
            { key: 'all', label: t('filterAll') },
            { key: 'mine', label: t('filterMine') },
            { key: 'theft', label: t('filterTheft') },
            { key: 'assault', label: t('filterAssault') },
            { key: 'vandalism', label: t('filterVandalism') },
            { key: 'suspicious', label: t('filterSuspicious') },
            { key: 'traffic_accident', label: t('filterAccident') }
          ].map((filter) => (
            <Button
              key={filter.key}
              variant={selectedFilter === filter.key ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedFilter(filter.key)}
              className={selectedFilter === filter.key ? 
                "bg-[#f3533b] hover:bg-[#f3533b]/90 text-white" : 
                "border-border text-gray-400 hover:text-white"
              }
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Список инцидентов */}
          <div className="pb-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-white">
            {t('recentIncidents')} ({filteredIncidents.length})
          </h2>
        </div>
        
        <div className="space-y-3">
          {filteredIncidents.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p>{t('noIncidents')}</p>
              <p className="text-sm">{t('beFirstToReport')}</p>
            </div>
          ) : (
            filteredIncidents.map((incident) => (
              <Card 
                key={incident.id} 
                className="bg-card/90 border-border cursor-pointer hover:bg-card/70 transition-colors rounded-2xl"
                style={{
                  borderRadius: '14px'
                }}
                onClick={() => handleIncidentClick(incident)}
              >
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center space-x-2 flex-1">
                        <Badge className={`${getIncidentTypeColor(incident.type)} text-white`}>
                          {t(incident.type)}
                        </Badge>
                        <Badge 
                          variant="outline" 
                          className={getSeverityColor(incident.severity)}
                        >
                          {t(incident.severity)}
                        </Badge>
                        {incident.user_id === user?.id && (
                          <Badge variant="outline" className="border-blue-500 text-blue-400 text-xs">
                            {t('createdByYou')}
                          </Badge>
                        )}
                        {/* Кнопка быстрого удаления для администраторов */}
                        {canDeleteIncident(incident.user_id) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-gray-400 hover:text-red-400 hover:bg-red-500/10 ml-2"
                            onClick={(e) => handleQuickDeleteIncident(incident.id, incident.user_id, e)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-white">{incident.title}</h3>
                    </div>
                    
                    <p className="text-gray-400 text-sm mb-2">{incident.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-xs text-gray-500">
                        <MapPin className="w-3 h-3 mr-1" />
                        {incident.location.address}
                      </div>
                      {/* Мини-карта с местоположением инцидента */}
                      <MiniMap 
                        lat={incident.location.lat}
                        lng={incident.location.lng}
                        size="sm"
                        className="flex-shrink-0"
                        onClick={(lat, lng) => flyToLocation(lat, lng)}
                      />
                    </div>
                    
                    {/* Информация о создании, видимая всем */}
                    <div className="mt-2 pt-2 border-t border-border">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center space-x-4">
                          <span>
                            {t('createdAt')}: {formatDateTimeAMPM(new Date(incident.created_at || incident.timestamp))}
                          </span>
                          {incident.user_id && (
                            <div onClick={(e) => e.stopPropagation()}>
                              <UserDisplayWrapper userId={incident.user_id} size="xs" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Дополнительная информация только для администраторов */}
                    {isAdmin() && (
                      <div className="mt-2 pt-2 border-t border-border">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>
                            {t('expiresAfter')} {INCIDENT_DURATION_LIMITS[incident.type as keyof typeof INCIDENT_DURATION_LIMITS] || 24} {t('hoursShort')}
                          </span>
                          {(() => {
                            const incidentWithCreatedAt = {
                              ...incident,
                              created_at: incident.created_at || incident.timestamp.toISOString()
                            };
                            const remainingHours = getRemainingTime(incidentWithCreatedAt);
                            const timeColor = getTimeIndicatorColor(remainingHours, INCIDENT_DURATION_LIMITS[incident.type as keyof typeof INCIDENT_DURATION_LIMITS] || 24);
                            
                            return (
                              <div className={`flex items-center ${timeColor}`}>
                                <Clock className="w-3 h-3 mr-1" />
                                {formatRemainingTime(remainingHours, t)} {t('remainingTime')}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* Добавляем счетчики */}
                    <div className="flex items-center gap-3 mt-2 pt-2 border-t border-border text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{incident.confirm_count || 0}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>{incident.reject_count || 0}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{incident.comments?.length || 0}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
        </div>
      </motion.div>

      {/* Диалоги */}
      <IncidentDetailDialog
        incident={selectedIncident}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onEdit={handleEditIncident}
        onDelete={(deletedId: string) => {
          // Удаляем маркер с карты и из Map
          if (map && markers.has(deletedId)) {
            const marker = markers.get(deletedId);
            if (marker) {
              marker.remove();
            }
            const newMarkers = new Map(markers);
            newMarkers.delete(deletedId);
            setMarkers(newMarkers);
          }

          // Обновляем данные через хук после удаления
          refetch();
        }}
      />

      <AlertRadiusDialog
        isOpen={isRadiusDialogOpen}
        onClose={() => {
          setIsRadiusDialogOpen(false);
          handleRadiusChange();
        }}
      />

      {/* SmartNotifications - теперь работает только с реальными данными */}
      <SmartNotifications 
        userLocation={userLocation}
        alertRadius={alertRadius}
        onNotificationsGenerated={handleNewNotifications}
        showNearbyOnly={notificationFilter === 'nearby'}
      />

      {/* User Menu */}
      <UserMenu
        isOpen={isUserMenuOpen}
        onClose={() => setIsUserMenuOpen(false)}
      />
      
      {/* Остальной контент */}
    </div>
  );
};

export default MainScreen;
