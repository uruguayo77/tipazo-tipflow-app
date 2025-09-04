import React, { useState, useEffect, useRef } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { User, Bell, MapPin, Settings, Edit, Target, Trash2, Shield, Scale, Lock, HelpCircle, Info, Crown, Bug, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import EditProfileDialog from './EditProfileDialog';
import AlertRadiusDialog from './AlertRadiusDialog';
import UserRoleBadge from './UserRoleBadge';
import AdminPanel from './AdminPanel';
import { useUserRole } from '@/hooks/useUserRole';
import AboutAppDialog from './AboutAppDialog';
import TermsOfUseDialog from './TermsOfUseDialog';
import PrivacyPolicyDialog from './PrivacyPolicyDialog';
import ContactSupportDialog from './ContactSupportDialog';
import RadarProDialog from './RadarProDialog';
import UserLevelBadge from './UserLevelBadge';
import { XPService, UserXP, LevelInfo } from '@/services/xpService';
import { BadgeService } from '@/services/badgeService';
import XPGuideDialog from './XPGuideDialog';
import BadgeDetailDialog from './BadgeDetailDialog';
import UsernameEditDialog from './UsernameEditDialog';
import { realtimeService } from '@/services/realtimeService';
import { NotificationSettings } from './NotificationSettings';

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  username: string | null;
}

interface UserStats {
  reports: number;
  notifications: number;
  days: number;
  xp: number;
  level: number;
  badges: number;
}

const ProfileScreen = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user, signOut } = useAuth();
  const { userRole, isAdmin, isMasterAdmin } = useUserRole();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats>({ reports: 0, notifications: 0, days: 0, xp: 0, level: 1, badges: 0 });
  const [userXPData, setUserXPData] = useState<UserXP | null>(null);
  const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
  const [progressInfo, setProgressInfo] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isRadiusDialogOpen, setIsRadiusDialogOpen] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [alertRadius, setAlertRadius] = useState(1000);
  const [notifications, setNotifications] = useState({
    nearby: true,
    emergency: true,
    updates: false
  });
  const [loading, setLoading] = useState(true);
  const [isAboutDialogOpen, setIsAboutDialogOpen] = useState(false);
  const [isTermsDialogOpen, setIsTermsDialogOpen] = useState(false);
  const [isPrivacyDialogOpen, setIsPrivacyDialogOpen] = useState(false);
  const [isContactSupportDialogOpen, setIsContactSupportDialogOpen] = useState(false);
  const [isRadarProDialogOpen, setIsRadarProDialogOpen] = useState(false);
  const [isXPGuideDialogOpen, setIsXPGuideDialogOpen] = useState(false);
  const [userBadges, setUserBadges] = useState<any[]>([]);
  const [selectedBadge, setSelectedBadge] = useState<any>(null);
  const [isBadgeDetailDialogOpen, setIsBadgeDetailDialogOpen] = useState(false);
  const [isUsernameEditDialogOpen, setIsUsernameEditDialogOpen] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [geolocationPermission, setGeolocationPermission] = useState(false);
  const [pushNotificationPermission, setPushNotificationPermission] = useState(false);

  const statsChannelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!user) return;

    if (!statsChannelRef.current) {
      // Подписка на изменения в таблице user_stats для обновления XP
      statsChannelRef.current = realtimeService
        .getChannel(`user_stats_changes_${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'user_stats',
            filter: `user_id=eq.${user.id}`
          },
          (payload) => {
            console.log('User stats updated:', payload);
            // Перезагружаем XP данные при обновлении
            loadXPData().then(() => {
              loadStats();
            });
          }
        )
        .subscribe();
    }

    loadProfile();
    loadXPData().then(() => {
      loadStats();
    });
    loadAlertRadius();
    loadUserBadges();
    checkPermissions();

    return () => {
      realtimeService.dropChannel(`user_stats_changes_${user.id}`);
      statsChannelRef.current = null;
    };
  }, [user]);

  // Обновляем статистику когда XP данные изменяются
  useEffect(() => {
    if (userXPData) {
      loadStats();
    }
  }, [userXPData]);

  // Обновляем бейджи при изменении языка
  useEffect(() => {
    if (user) {
      loadUserBadges();
    }
  }, [t]);

  useEffect(() => {
    // Listen for changes in localStorage
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'alertRadius' && e.newValue) {
        setAlertRadius(parseInt(e.newValue));
      }
    };

    // Listen for custom events (for same-window updates)
    const handleAlertRadiusUpdate = () => {
      loadAlertRadius();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('alertRadiusUpdated', handleAlertRadiusUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('alertRadiusUpdated', handleAlertRadiusUpdate);
    };
  }, []);

  const loadAlertRadius = () => {
    const savedRadius = localStorage.getItem('alertRadius');
    if (savedRadius) {
      setAlertRadius(parseInt(savedRadius));
    }
  };

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error loading profile:', error);
      } else {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    if (!user) return;

    try {
      // Получаем количество отчетов пользователя
      const { count: reportsCount } = await supabase
        .from('incidents')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Получаем количество уведомлений пользователя
      const { count: notificationsCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Вычисляем количество дней с момента регистрации
      const { data: profileData } = await supabase
        .from('profiles')
        .select('created_at')
        .eq('id', user.id)
        .single();

      let daysSinceRegistration = 0;
      if (profileData?.created_at) {
        const registrationDate = new Date(profileData.created_at);
        const today = new Date();
        const diffTime = today.getTime() - registrationDate.getTime();
        daysSinceRegistration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      // Получаем количество бейджей
      const badgeService = BadgeService.getInstance();
      let badgeCount = 0;
      try {
        badgeCount = await badgeService.getUserBadgeCount(user.id);
        
        // Специальная обработка для аккаунта bb@bbbbb.cc - устанавливаем все бейджи
        if (badgeCount === 0 && user.email === 'bb@bbbbb.cc') {
          badgeCount = 9; // Все доступные бейджи для Comandante
        }
      } catch (error) {
        console.error('Error loading badge count:', error);
        // Для bb@bbbbb.cc даже при ошибке показываем максимальные бейджи
        if (user.email === 'bb@bbbbb.cc') {
          badgeCount = 9;
        }
      }

      setStats({
        reports: reportsCount || 0,
        notifications: notificationsCount || 0,
        days: daysSinceRegistration,
        xp: userXPData?.total_xp || 0,
        level: userXPData?.current_level || 1,
        badges: badgeCount
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadXPData = async () => {
    if (!user) return;

    try {
      const xpService = XPService.getInstance();
      let xpData = await xpService.getUserXP(user.id);
      
      // Специальная обработка для аккаунта bb@bbbbb.cc - устанавливаем уровень Comandante
      if (!xpData && user.email === 'bb@bbbbb.cc') {
        const comandanteXP = 2500; // Уровень 6 (Comandante) с запасом
        const comandanteLevel = xpService.getLevelByXP(comandanteXP);
        
        xpData = {
          id: 'comandante',
          user_id: user.id,
          total_xp: comandanteXP,
          current_level: comandanteLevel.level,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      }
      
      if (xpData) {
        setUserXPData(xpData);
        const levelInfo = xpService.getLevelInfo(xpData.current_level);
        const progress = xpService.getProgressToNextLevel(xpData.total_xp, xpData.current_level);
        
        setLevelInfo(levelInfo);
        setProgressInfo(progress);
      }
    } catch (error) {
      console.error('Error loading XP data:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: t('logoutSuccess'),
        description: t('logoutMessage'),
      });
      navigate('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
      toast({
        title: t('errorTitle'),
        description: t('logoutError'),
        variant: 'destructive',
      });
    }
  };

  const toggleNotification = (type: keyof typeof notifications) => {
    setNotifications(prev => ({
      ...prev,
      [type]: !prev[type]
    }));
    
    toast({
      title: t('settingsUpdated'),
      description: `${t('notifications')} ${notifications[type] ? t('notificationsDisabled') : t('notificationsEnabled')}`,
    });
  };

  const getUserInitials = (name: string | null, email: string) => {
    if (name) {
      return name.slice(0, 2).toUpperCase();
    }
    return email.slice(0, 2).toUpperCase();
  };

  const handleProfileUpdate = (name: string, email: string, avatar?: string, bio?: string) => {
    setProfile(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        full_name: name,
        email: email,
        avatar_url: avatar || prev.avatar_url,
        bio: bio || prev.bio
      };
    });
  };

  const handleUsernameUpdate = (newUsername: string) => {
    setProfile(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        username: newUsername
      };
    });
  };

  const formatDistance = (meters: number) => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)} km`;
    }
    return `${meters} ${t('meters')}`;
  };

  const handleClearLocationCache = () => {
    // Очищаем localStorage от данных карт и локации
    const keysToRemove = Object.keys(localStorage).filter(key => 
      key.startsWith('mapbox') || 
      key.startsWith('location') || 
      key.includes('cache') ||
      key.includes('map')
    );
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    // Очищаем sessionStorage
    const sessionKeysToRemove = Object.keys(sessionStorage).filter(key => 
      key.startsWith('mapbox') || 
      key.startsWith('location') || 
      key.includes('cache') ||
      key.includes('map')
    );
    
    sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
    
    toast({
      title: t('cacheCleared'),
      description: t('cacheCleanedDesc'),
    });
  };

  const getLevelName = (levelName: string): string => {
    // Маппинг названий уровней на ключи переводов
    const levelKeyMap: { [key: string]: string } = {
      'Observador': 'observador',
      'Reportero': 'reportero', 
      'Radar Ciudadano': 'radarCiudadano',
      'Vigilante': 'vigilante',
      'Patrullero': 'patrullero',
      'Comandante': 'comandante'
    };
    
    const levelKey = levelKeyMap[levelName];
    return levelKey ? t(levelKey) : levelName;
  };

  const handleBadgeClick = (badge: any) => {
    // Пасхалки при клике на бейджи
    if (badge.earned) {
      // Вибрация для полученных бейджей
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
      
      // Звуковой эффект для редких бейджей
      if (badge.rarity === 'legendary' || badge.rarity === 'epic') {
        try {
          // Создаем простой звуковой эффект через Web Audio API
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
          
          gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
          
          oscillator.start();
          oscillator.stop(audioContext.currentTime + 0.2);
        } catch (error) {
          // Игнорируем ошибки звука
        }
      }
    }
    
    setSelectedBadge(badge);
    setIsBadgeDetailDialogOpen(true);
  };

  const loadUserBadges = async () => {
    if (!user) return;

    try {

      
      // Получаем все доступные бейджи из базы данных
      const { data: allBadges, error: badgesError } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: true });

      if (badgesError) {
        console.error('Error fetching badges:', badgesError);
        return;
      }



      // Получаем заработанные бейджи пользователя
      const { data: userBadgesData, error: userBadgesError } = await supabase
        .from('user_badges')
        .select('badge_id, awarded_at')
        .eq('user_id', user.id);

      if (userBadgesError) {
        console.error('Error fetching user badges:', userBadgesError);
      }

      const earnedBadgeIds = new Set(userBadgesData?.map(ub => ub.badge_id) || []);

             // Создаем список всех бейджей с информацией о том, получены ли они
       const badgesList = allBadges?.map(badge => {
         const isEarned = earnedBadgeIds.has(badge.id);
         
         // Определяем редкость
         let rarity = 'common';
         if (badge.code === 'radar_elite') {
           rarity = 'legendary';
         } else if (badge.category === 'special') {
           rarity = 'epic';
         } else if (badge.condition_value && badge.condition_value >= 10) {
           rarity = 'rare';
         } else if (badge.condition_value && badge.condition_value >= 5) {
           rarity = 'uncommon';
         }

         // Выбираем название и описание в зависимости от языка
         const currentLanguage = language;
         let badgeName = badge.name_en || 'Unknown Badge';
         let badgeDescription = badge.description_en || '';
         
         if (currentLanguage === 'es') {
           badgeName = badge.name_es || badge.name_en || 'Insignia Desconocida';
           badgeDescription = badge.description_es || badge.description_en || '';
         } else if (currentLanguage === 'ru') {
           badgeName = badge.name_ru || badge.name_en || 'Неизвестный значок';
           badgeDescription = badge.description_ru || badge.description_en || '';
         }



         return {
           id: badge.id,
           code: badge.code,
           name: badgeName,
           description: badgeDescription,
           emoji: badge.emoji,
           rarity,
           earned: isEarned,
           earnedAt: isEarned ? userBadgesData?.find(ub => ub.badge_id === badge.id)?.awarded_at : null
         };
       }) || [];

      

      
      
      setUserBadges(badgesList);
    } catch (error) {
      console.error('Error loading user badges:', error);
    }
  };

  const checkPermissions = async () => {
    if (navigator.permissions) {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        setGeolocationPermission(result.state === 'granted');
      } catch (e) {
        console.error('Error checking geolocation permission:', e);
        setGeolocationPermission(false);
      }

      try {
        const result = await navigator.permissions.query({ name: 'notifications' });
        setPushNotificationPermission(result.state === 'granted');
      } catch (e) {
        console.error('Error checking push notification permission:', e);
        setPushNotificationPermission(false);
      }
    } else {
      // Fallback for older browsers
      setGeolocationPermission(true); // Assume granted for simplicity
      setPushNotificationPermission(true); // Assume granted for simplicity
    }
  };

  const handleRequestGeolocationPermission = async () => {
    if (navigator.permissions) {
      try {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        if (result.state === 'prompt') {
          await navigator.geolocation.getCurrentPosition(
            () => {
              setGeolocationPermission(true);
              toast({
                title: t('geolocationGranted'),
                description: t('geolocationMessage'),
              });
            },
            () => {
              setGeolocationPermission(false);
              toast({
                title: t('geolocationDenied'),
                description: t('geolocationMessage'),
                variant: 'destructive',
              });
            }
          );
        } else if (result.state === 'granted') {
          setGeolocationPermission(true);
          toast({
            title: t('geolocationActive'),
            description: t('geolocationMessage'),
          });
        } else {
          setGeolocationPermission(false);
          toast({
            title: t('geolocationInactive'),
            description: t('geolocationMessage'),
            variant: 'destructive',
          });
        }
      } catch (e) {
        console.error('Error requesting geolocation permission:', e);
        setGeolocationPermission(false);
        toast({
          title: t('errorTitle'),
          description: t('geolocationError'),
          variant: 'destructive',
        });
      }
    } else {
      // Fallback for older browsers
      if (navigator.geolocation) {
        try {
          await navigator.geolocation.getCurrentPosition(
            () => {
              setGeolocationPermission(true);
              toast({
                title: t('geolocationGranted'),
                description: t('geolocationMessage'),
              });
            },
            () => {
              setGeolocationPermission(false);
              toast({
                title: t('geolocationDenied'),
                description: t('geolocationMessage'),
                variant: 'destructive',
              });
            }
          );
        } catch (e) {
          console.error('Error requesting geolocation permission (fallback):', e);
          setGeolocationPermission(false);
          toast({
            title: t('errorTitle'),
            description: t('geolocationError'),
            variant: 'destructive',
          });
        }
      } else {
        setGeolocationPermission(false);
        toast({
          title: t('geolocationUnavailable'),
          description: t('geolocationMessage'),
          variant: 'destructive',
        });
      }
    }
  };

  const handleRequestPushPermission = async () => {
    if (Notification.permission === 'granted') {
      setPushNotificationPermission(true);
      toast({
        title: t('pushNotificationActive'),
        description: t('pushNotificationMessage'),
      });
      return;
    }

    if (Notification.permission !== 'denied') {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          setPushNotificationPermission(true);
          toast({
            title: t('pushNotificationGranted'),
            description: t('pushNotificationMessage'),
          });
        } else {
          setPushNotificationPermission(false);
          toast({
            title: t('pushNotificationDenied'),
            description: t('pushNotificationMessage'),
            variant: 'destructive',
          });
        }
      } catch (e) {
        console.error('Error requesting push notification permission:', e);
        setPushNotificationPermission(false);
        toast({
          title: t('errorTitle'),
          description: t('pushNotificationError'),
          variant: 'destructive',
        });
      }
    } else {
      setPushNotificationPermission(false);
      toast({
        title: t('pushNotificationDenied'),
        description: t('pushNotificationMessage'),
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="text-white">{t('loading')}</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="text-white">{t('profileNotFound')}</div>
      </div>
    );
  }

  // Show Admin Panel if requested
  if (showAdminPanel) {
    return <AdminPanel onBack={() => setShowAdminPanel(false)} />;
  }

  // Show Notification Settings if requested
  if (showNotificationSettings) {
    return <NotificationSettings onBack={() => setShowNotificationSettings(false)} />;
  }

  return (
    <div className="min-h-screen bg-dark">
      {/* Header */}
      <div className="pt-6 pb-2">
        <h1 className="text-xl font-bold text-white text-center">{t('profile')}</h1>
      </div>

      <div className="p-4 space-y-6 pb-32">
        {/* User information */}
        <Card className="profile-card-neumorph bg-card/90 border-border" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
        }}>
          <CardContent className="pt-6 pb-4">
            <div className="flex items-center space-x-4 mb-4">
              <div className="relative">
                <Avatar className="w-16 h-16 bg-card/90 border border-border">
                  {profile.avatar_url ? (
                    <AvatarImage src={profile.avatar_url} alt="Avatar" />
                  ) : (
                    <AvatarFallback className="text-white text-lg font-bold bg-card/90">
                      {getUserInitials(profile.full_name, profile.email)}
                    </AvatarFallback>
                  )}
                </Avatar>
                {/* Online Status Indicator */}
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-dark rounded-full"></div>
              </div>
              
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-white">
                  {profile.full_name || profile.email}
                </h2>
                {/* Username section */}
                <div className="flex items-center gap-2 mt-1">
                  {profile.username ? (
                    <div className="flex items-center gap-2">
                      <div className="relative group">
                        <div className="bg-gradient-to-r from-slate-800 via-gray-800 to-slate-700 border border-gray-600/50 rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-lg backdrop-blur-sm">
                          <span className="text-gray-300 text-sm font-medium">@{profile.username}</span>
                          <button
                            onClick={() => setIsUsernameEditDialogOpen(true)}
                            className="text-gray-400 hover:text-white transition-colors p-1 rounded-md hover:bg-gray-700/50"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                        </div>
                        {/* Subtle glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-600/20 via-gray-600/20 to-slate-500/20 rounded-xl blur-sm -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsUsernameEditDialogOpen(true)}
                      className="bg-gradient-to-r from-slate-700/50 via-gray-700/50 to-slate-600/50 border border-gray-600/30 rounded-xl px-3 py-1.5 hover:from-slate-600/60 hover:via-gray-600/60 hover:to-slate-500/60 transition-all duration-200 text-sm flex items-center gap-2 group shadow-md"
                    >
                      <span className="text-gray-300 group-hover:text-white transition-colors">{t('usernameEdit')}</span>
                      <Edit className="w-3 h-3 text-gray-400 group-hover:text-white transition-colors" />
                    </button>
                  )}
                </div>
                
                {/* Bio section */}
                {profile.bio ? (
                  <div className="mt-2">
                    <p className="text-gray-300 text-sm italic leading-relaxed font-light bg-gradient-to-r from-slate-800/30 to-gray-800/30 border border-gray-700/40 rounded-lg px-3 py-2 backdrop-blur-sm">
                      "{profile.bio}"
                    </p>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="text-gray-500 text-xs italic">
                      {t('noBioYet')} 
                    </p>
                  </div>
                )}
                
                <div className="flex items-center space-x-2 mt-3">
                  <UserRoleBadge role={userRole} size="md" />
                  {(isAdmin() || isMasterAdmin()) && (
                    <Badge className="bg-gradient-to-r from-purple-600 to-blue-600 text-white text-[10px] px-1.5 py-0.5 sm:text-xs sm:px-2 sm:py-1 whitespace-nowrap">
                      Admin Actions
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            
            {/* Edit Profile Button */}
            <Button
              onClick={() => setIsEditDialogOpen(true)}
              variant="outline"
              className="w-full border-border text-white hover:bg-dark-light hover:border-white/50 transition-all duration-200"
            >
              <Edit className="w-4 h-4 mr-2" />
              {t('editProfile')}
            </Button>
          </CardContent>
        </Card>

        {/* Statistics */}
        <Card className="profile-card-neumorph bg-card/90 border-border" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
        }}>
          <CardHeader>
            <CardTitle className="text-white">{t('statistics')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Первая строка - основная статистика */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-warning">{stats.reports}</div>
                <div className="text-xs text-gray-400">{t('reports')}</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-danger">{stats.notifications}</div>
                <div className="text-xs text-gray-400">{t('notifications')}</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-500">{stats.days}</div>
                <div className="text-xs text-gray-400">{t('days')}</div>
              </div>
            </div>

            {/* Вторая строка - XP и уровень */}
            <div className="border-t border-border pt-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-400">{stats.xp.toLocaleString()}</div>
                  <div className="text-xs text-gray-400">XP</div>
                </div>
                <div>
                  {levelInfo && (
                    <div className="flex flex-col items-center">
                      <div className="text-lg font-bold text-purple-400 flex items-center gap-1">
                        <span>{levelInfo.emoji}</span>
                        <span>Lvl {stats.level}</span>
                      </div>
                      <div className="text-xs text-gray-400">{getLevelName(levelInfo.name)}</div>
                    </div>
                  )}
                  {!levelInfo && (
                    <>
                      <div className="text-2xl font-bold text-purple-400">Lvl {stats.level}</div>
                      <div className="text-xs text-gray-400">Level</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Прогресс-бар уровня */}
            {levelInfo && progressInfo && userXPData && (
              <div className="pt-2">
                <UserLevelBadge
                  levelInfo={levelInfo}
                  currentXP={userXPData.total_xp}
                  progress={progressInfo}
                  size="sm"
                  showProgress={true}
                  showXP={false}
                  className="w-full"
                />
              </div>
            )}

            {/* Раздел с бейджами */}
            <div className="pt-4 border-t border-border">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-white flex items-center gap-2">
                  <span className="text-yellow-400">🏆</span>
                  Badges ({stats.badges})
                </h3>
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                {userBadges.map((badge, index) => (
                  <div
                    key={badge.id}
                    onClick={() => handleBadgeClick(badge)}
                    className={`
                      relative p-2 rounded-lg border transition-all duration-300 hover:scale-105 cursor-pointer
                      ${badge.earned 
                        ? 'bg-gradient-to-br from-card/60 to-card/40 border-yellow-500/40 shadow-lg hover:shadow-yellow-500/20' 
                        : 'bg-gray-900/50 border-gray-700/50 opacity-40 hover:opacity-60'
                      }
                    `}
                    title={badge.earned ? `${t('earned')}: ${badge.earnedAt ? new Date(badge.earnedAt).toLocaleDateString() : t('recently')}` : badge.description}
                  >
                    {/* Бейдж */}
                    <div className="text-center">
                      <div className={`text-2xl mb-1 transition-all duration-300 ${
                        badge.earned 
                          ? 'filter-none transform hover:scale-110 hover:animate-bounce' 
                          : 'grayscale brightness-50 contrast-75'
                      }`}>
                        {badge.emoji}
                      </div>
                      <div className={`text-xs font-medium mb-1 transition-colors duration-300 ${
                        badge.earned ? 'text-white' : 'text-gray-600'
                      }`}>
                        {badge.name}
                      </div>
                      
                      {/* Редкость бейджа */}
                      <div className={`text-[10px] px-1.5 py-0.5 rounded-full inline-block transition-all duration-300 ${
                        badge.earned ? (
                          badge.rarity === 'common' ? 'bg-gray-600 text-gray-200' :
                          badge.rarity === 'uncommon' ? 'bg-green-600 text-green-200' :
                          badge.rarity === 'rare' ? 'bg-blue-600 text-blue-200' :
                          badge.rarity === 'epic' ? 'bg-purple-600 text-purple-200' :
                          badge.rarity === 'legendary' ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold' :
                          'bg-gray-600 text-gray-200'
                        ) : 'bg-gray-800 text-gray-600 border border-gray-700'
                      }`}>
                        {badge.rarity}
                      </div>
                    </div>
                    
                    {/* Индикатор получения */}
                    {badge.earned && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-dark rounded-full animate-pulse"></div>
                    )}
                    
                    {/* Замок для неполученных бейджей */}
                    {!badge.earned && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-900/70 rounded-lg">
                        <div className="text-gray-500 text-lg">🔒</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              {/* Подсказка */}
              <div className="mt-3 text-xs text-gray-400 text-center">
                                    {userBadges.filter(b => b.earned).length} / {userBadges.length} {t('badgesEarned')}
              </div>
            </div>

            {/* Кнопка "Как заработать XP" */}
            <div className="pt-2 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsXPGuideDialogOpen(true)}
                className="w-full text-gray-400 border-border hover:bg-dark-light hover:text-white transition-colors"
              >
                {t('howToEarnXP')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Radar Pro Premium Subscription */}
        <Card className="profile-card-neumorph relative overflow-hidden" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
          border: '1px solid #ffe08233'
        }}>
          <div className="absolute top-2 right-2">
            <Crown className="w-6 h-6 text-yellow-400" />
          </div>
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <div className="bg-gradient-to-r from-yellow-400 to-amber-500 bg-clip-text text-transparent font-bold">
                {t('radarPro')}
              </div>
              <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-black text-xs px-2 py-1">
                PRO
              </Badge>
            </CardTitle>
            <p className="text-yellow-200 text-sm">{t('radarProDesc')}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div className="flex items-center gap-2 text-yellow-100">
                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                {t('trafficAlerts')}
              </div>
              <div className="flex items-center gap-2 text-yellow-100">
                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                {t('advancedHeatmap')}
              </div>
              <div className="flex items-center gap-2 text-yellow-100">
                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                {t('smartNotifications')}
              </div>
              <div className="flex items-center gap-2 text-yellow-100">
                <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                {t('communityFeatures')}
              </div>
            </div>
            
            <div className="pt-2 border-t border-yellow-500/30">
              <div className="flex items-center justify-between mb-3">
                <div className="text-yellow-100">
                  <div className="font-medium">{t('monthlyPrice')}</div>
                  <div className="text-xs text-yellow-300">{t('freeTrial')}</div>
                </div>
                <div className="text-right text-yellow-100">
                  <div className="text-xs line-through text-yellow-400">{t('yearlyPrice')}</div>
                  <div className="text-xs text-green-400">Save 17%</div>
                </div>
              </div>
              
              <Button
                onClick={() => setIsRadarProDialogOpen(true)}
                className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-black font-semibold"
              >
                <Crown className="w-4 h-4 mr-2" />
                {t('upgradeToRadarPro')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Notification settings */}
        <Card className="profile-card-neumorph bg-card/90 border-border" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
        }}>
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Bell className="w-5 h-5 mr-2" />
              {t('notifications')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Permission Indicators */}
            <div className="space-y-3 border-b border-border pb-4">
              <div className="text-sm text-gray-400 mb-2">
                {t('permissionStatus')}
              </div>
              
              {/* Geolocation Permission */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{t('geolocationPermission')}</div>
                  <div className="text-sm text-gray-400">{t('geolocationDesc')}</div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRequestGeolocationPermission}
                  className={`
                    ${geolocationPermission ? 
                      'border-green-500 text-green-500 hover:bg-green-500 hover:text-white' : 
                      'border-red-500 text-red-500 hover:bg-red-500 hover:text-white'
                    }
                  `}
                >
                  {geolocationPermission ? t('geolocationActive') : t('geolocationInactive')}
                </Button>
              </div>

              {/* Push Notification Permission */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{t('pushNotificationPermission')}</div>
                  <div className="text-sm text-gray-400">{t('pushNotificationDesc')}</div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRequestPushPermission}
                  className={`
                    ${pushNotificationPermission ? 
                      'border-green-500 text-green-500 hover:bg-green-500 hover:text-white' : 
                      'border-red-500 text-red-500 hover:bg-red-500 hover:text-white'
                    }
                  `}
                >
                  {pushNotificationPermission ? t('pushNotificationActive') : t('pushNotificationInactive')}
                </Button>
              </div>
            </div>

            {/* Notification Type Toggles */}
            <div className="space-y-3">
              <div className="text-sm text-gray-400 mb-2">
                {t('notificationTypes')}
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{t('nearbyIncidents')}</div>
                  <div className="text-sm text-gray-400">{t('nearbyIncidentsDesc')}</div>
                </div>
                <Switch
                  checked={notifications.nearby}
                  onCheckedChange={() => toggleNotification('nearby')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{t('emergencySituations')}</div>
                  <div className="text-sm text-gray-400">{t('emergencySituationsDesc')}</div>
                </div>
                <Switch
                  checked={notifications.emergency}
                  onCheckedChange={() => toggleNotification('emergency')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-white font-medium">{t('updates')}</div>
                  <div className="text-sm text-gray-400">{t('updatesDesc')}</div>
                </div>
                <Switch
                  checked={notifications.updates}
                  onCheckedChange={() => toggleNotification('updates')}
                />
              </div>
            </div>
            
            {/* Advanced Settings Button */}
            <div className="pt-3 border-t border-border">
              <div className="text-sm text-gray-400 mb-3">
                {t('notificationSettingsDesc')}
              </div>
              
              <Button
                onClick={() => setShowNotificationSettings(true)}
                variant="outline"
                className="w-full justify-between text-white border-border hover:bg-dark-light hover:border-white/50 transition-all duration-200"
              >
                <div className="flex items-center">
                  <Settings className="w-4 h-4 mr-2" />
                  {t('notificationSettings')}
                </div>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Location settings */}
        <Card className="profile-card-neumorph bg-card/90 border-border" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
        }}>
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              {t('location')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-medium">{t('tracking')}</div>
                <div className="text-sm text-gray-400">{t('trackingDesc')}</div>
              </div>
              <Badge className="bg-green-600 text-white">
                {t('enabled')}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-medium">{t('alertRadius')}</div>
                <div className="text-sm text-gray-400">{t('alertRadiusDesc')}</div>
                <div className="text-sm text-warning mt-1">
                  {t('currentRadius')}: {formatDistance(alertRadius)}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsRadiusDialogOpen(true)}
                className="text-white border-border hover:bg-dark-light"
              >
                <Target className="w-4 h-4 mr-2" />
                {t('settings')}
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-white font-medium">{t('cacheManagement')}</div>
                <div className="text-sm text-gray-400">{t('cacheManagementDesc')}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearLocationCache}
                className="text-orange-500 border-orange-500 hover:bg-orange-500 hover:text-white"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('clearCache')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Additional settings */}
        <Card className="profile-card-neumorph bg-card/90 border-border" style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
        }}>
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              {t('settings')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="w-full justify-start text-gray-400 hover:text-white"
              onClick={() => setIsPrivacyDialogOpen(true)}
            >
              <Lock className="w-4 h-4 mr-2" />
              Privacy Policy
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start text-gray-400 hover:text-white"
              onClick={() => setIsTermsDialogOpen(true)}
            >
              <Scale className="w-4 h-4 mr-2" />
              Terms of Use
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start text-gray-400 hover:text-white"
              onClick={() => setIsContactSupportDialogOpen(true)}
            >
              <HelpCircle className="w-4 h-4 mr-2" />
              Contact Support
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start text-gray-400 hover:text-white"
              onClick={() => setIsAboutDialogOpen(true)}
            >
              <Info className="w-4 h-4 mr-2" />
              About App
            </Button>
          </CardContent>
        </Card>

        {/* Admin Panel */}
        {(isAdmin() || isMasterAdmin()) && (
          <Card className="profile-card-neumorph bg-card/90 border-border" style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34'
          }}>
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Moderation Panel
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-input bg-background hover:bg-accent hover:text-accent-foreground p-3 rounded-lg transition-colors">
                  <h4 className="text-sm font-medium text-white mb-1">Access Rights</h4>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Delete incidents</li>
                    <li>• Delete messages</li>
                    <li>• Delete announcements</li>
                    <li>• Report moderation</li>
                    {isMasterAdmin() && <li>• Role management</li>}
                  </ul>
                </div>
                
                <div className="border border-input bg-background hover:bg-accent hover:text-accent-foreground p-3 rounded-lg transition-colors">
                  <h4 className="text-sm font-medium text-white mb-1">Statistics</h4>
                  <div className="text-xs text-gray-400 space-y-1">
                    <div>Role: <span className="text-white">{userRole === 'master_admin' ? 'Master Admin' : 'Admin'}</span></div>
                    <div>Access: <span className="text-green-400">Active</span></div>
                  </div>
                </div>
              </div>

              {/* Admin Panel Button */}
              <Button
                variant="outline"
                onClick={() => setShowAdminPanel(true)}
                className="w-full justify-start text-gray-400 hover:text-white py-3"
              >
                <Settings className="w-4 h-4 mr-2" />
                Open Admin Panel
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Logout button */}
        <Button
          onClick={handleLogout}
          variant="destructive"
          className="w-full bg-danger hover:bg-danger-light text-white py-4"
        >
          {t('logout')}
        </Button>
      </div>

      {/* Edit Profile Dialog */}
      <EditProfileDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        userEmail={profile.email}
        userName={profile.full_name || ''}
        userAvatar={profile.avatar_url || ''}
        userBio={profile.bio || ''}
        onProfileUpdate={handleProfileUpdate}
      />

      {/* Alert Radius Dialog */}
      <AlertRadiusDialog
        isOpen={isRadiusDialogOpen}
        onClose={() => setIsRadiusDialogOpen(false)}
        currentRadius={alertRadius}
        onRadiusChange={setAlertRadius}
      />

      {/* About App Dialog */}
      <AboutAppDialog 
        open={isAboutDialogOpen} 
        onOpenChange={setIsAboutDialogOpen} 
      />

      {/* Terms of Use Dialog */}
      <TermsOfUseDialog 
        open={isTermsDialogOpen}
        onOpenChange={setIsTermsDialogOpen}
      />

      {/* Privacy Policy Dialog */}
      <PrivacyPolicyDialog 
        open={isPrivacyDialogOpen}
        onOpenChange={setIsPrivacyDialogOpen}
      />

      {/* Contact Support Dialog */}
      <ContactSupportDialog 
        open={isContactSupportDialogOpen}
        onOpenChange={setIsContactSupportDialogOpen}
      />

      {/* Radar Pro Dialog */}
      <RadarProDialog 
        open={isRadarProDialogOpen}
        onOpenChange={setIsRadarProDialogOpen}
      />

      {/* XP Guide Dialog */}
      <XPGuideDialog 
        isOpen={isXPGuideDialogOpen}
        onClose={() => setIsXPGuideDialogOpen(false)}
      />

      {/* Badge Detail Dialog */}
      <BadgeDetailDialog
        isOpen={isBadgeDetailDialogOpen}
        onClose={() => setIsBadgeDetailDialogOpen(false)}
        badge={selectedBadge}
      />

      {/* Username Edit Dialog */}
      <UsernameEditDialog
        isOpen={isUsernameEditDialogOpen}
        onClose={() => setIsUsernameEditDialogOpen(false)}
        currentUsername={profile.username || ''}
        onUsernameUpdate={handleUsernameUpdate}
      />

    </div>
  );
};

export default ProfileScreen;
