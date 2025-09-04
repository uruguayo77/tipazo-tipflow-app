import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useUserRole } from '@/hooks/useUserRole';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, Shield, Settings, Users, Loader2 } from 'lucide-react';
import { NotificationGroup } from './NotificationGroup';
import { NotificationToggle } from './NotificationToggle';
import { notificationSettingsService, type NotificationSettings as NotificationSettingsType } from '@/services/notificationSettingsService';

interface NotificationSettingsComponentProps {
  onBack?: () => void;
}

export const NotificationSettings: React.FC<NotificationSettingsComponentProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isAdmin } = useUserRole();
  
  // State management with optimistic updates
  const [settings, setSettings] = useState<NotificationSettingsType>({
    proximity: {
      incident_nearby: true,
      friend_nearby: false,
      area_activity: true,
      emergency_alert: true // Переносим сюда
    },
    admin: {
      admin_action: true
      // emergency_alert удаляем отсюда
    },
    social: {
      friend_request: false,
      message_received: true
    }
  });

  const [loading, setLoading] = useState(false);
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, [user?.id]);

  const loadSettings = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const userSettings = await notificationSettingsService.getSettings(user.id);
      if (userSettings) {
        // Обновляем структуру настроек с миграцией
        const legacyAdminSettings = userSettings.admin as any; // Временный cast для миграции
        
        setSettings({
          proximity: {
            incident_nearby: userSettings.proximity?.incident_nearby ?? true,
            friend_nearby: userSettings.proximity?.friend_nearby ?? false,
            area_activity: userSettings.proximity?.area_activity ?? true,
            emergency_alert: userSettings.proximity?.emergency_alert ?? legacyAdminSettings?.emergency_alert ?? true
          },
          admin: {
            admin_action: userSettings.admin?.admin_action ?? true
          },
          social: {
            friend_request: userSettings.social?.friend_request ?? false,
            message_received: userSettings.social?.message_received ?? true
          }
        });
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
      toast({
        title: t('notificationSettingsError'),
        description: 'Failed to load notification settings',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  // Adapter function for NotificationToggle interface
  const handleToggleAdapter = async (id: string, enabled: boolean) => {
    const [group, setting] = id.split('.');
    await handleToggle(group as keyof NotificationSettingsType, setting, enabled);
  };

  // Update notification setting with optimistic updates
  const handleToggle = async (group: keyof NotificationSettingsType, setting: string, enabled: boolean) => {
    if (!user?.id) return;

    const toggleId = `${group}.${setting}`;
    setSavingStates(prev => ({ ...prev, [toggleId]: true }));

    // Optimistic update
    const previousSettings = { ...settings };
    const updatedSettings = {
      ...settings,
      [group]: {
        ...settings[group],
        [setting]: enabled
      }
    };
    setSettings(updatedSettings);

    try {
      await notificationSettingsService.updateSetting(user.id, toggleId, enabled);
      toast({
        title: t('notificationSettingsUpdated'),
        description: t('notificationSettingsSaved'),
      });
    } catch (error) {
      // Rollback on error
      setSettings(previousSettings);
      console.error('Failed to update notification settings:', error);
      toast({
        title: 'Error', 
        description: t('notificationSettingsError'),
        variant: 'destructive',
      });
    } finally {
      setSavingStates(prev => ({ ...prev, [toggleId]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 px-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="text-white hover:text-white hover:bg-white/10 p-2 rounded-lg flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h2 className="text-xl font-semibold text-white text-center flex-1 mx-4">
          {t('notificationSettings')}
        </h2>
        <div className="w-10" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-white" />
        </div>
      ) : (
        <div className="space-y-6 px-2 pb-24">
          {/* Proximity/Safety Notifications Group */}
          <NotificationGroup
            icon={<Shield className="w-5 h-5" />}
            title={t('proximityNotifications')}
            description={t('proximityNotificationsDesc')}
          >
            <NotificationToggle
              id="proximity.incident_nearby"
              label={t('incidentNearby')}
              description={t('incidentNearbyDesc')}
              enabled={settings.proximity.incident_nearby}
              loading={savingStates['proximity.incident_nearby']}
              onToggle={handleToggleAdapter}
            />
            <NotificationToggle
              id="proximity.friend_nearby"
              label={t('friendNearby')}
              description={t('friendNearbyDesc')}
              enabled={settings.proximity.friend_nearby}
              loading={savingStates['proximity.friend_nearby']}
              onToggle={handleToggleAdapter}
            />
            <NotificationToggle
              id="proximity.area_activity"
              label={t('areaActivity')}
              description={t('areaActivityDesc')}
              enabled={settings.proximity.area_activity}
              loading={savingStates['proximity.area_activity']}
              onToggle={handleToggleAdapter}
            />
            <NotificationToggle
              id="proximity.emergency_alert"
              label={t('emergencyAlert')}
              description={t('emergencyAlertDesc')}
              enabled={settings.proximity.emergency_alert}
              loading={savingStates['proximity.emergency_alert']}
              onToggle={handleToggleAdapter}
            />
          </NotificationGroup>

          {/* Admin Notifications Group - Только для администраторов */}
          {isAdmin() && (
            <NotificationGroup
              icon={<Settings className="w-5 h-5" />}
              title={t('adminNotifications')}
              description={t('adminNotificationsDesc')}
            >
              <NotificationToggle
                id="admin.admin_action"
                label={t('adminAction')}
                description={t('adminActionDesc')}
                enabled={settings.admin.admin_action}
                loading={savingStates['admin.admin_action']}
                onToggle={handleToggleAdapter}
              />
            </NotificationGroup>
          )}

          {/* Social Notifications Group */}
          <NotificationGroup
            icon={<Users className="w-5 h-5" />}
            title={t('socialNotifications')}
            description={t('socialNotificationsDesc')}
          >
            <NotificationToggle
              id="social.friend_request"
              label={t('friendRequest')}
              description={t('friendRequestDesc')}
              enabled={settings.social.friend_request}
              loading={savingStates['social.friend_request']}
              onToggle={handleToggleAdapter}
            />
            <NotificationToggle
              id="social.message_received"
              label={t('messageReceived')}
              description={t('messageReceivedDesc')}
              enabled={settings.social.message_received}
              loading={savingStates['social.message_received']}
              onToggle={handleToggleAdapter}
            />
          </NotificationGroup>
        </div>
      )}
    </div>
  );
}; 