import { supabase } from '@/integrations/supabase/client';

export interface NotificationSettings {
  proximity: ProximitySettings;
  admin: AdminSettings;
  social: SocialSettings;
}

export interface ProximitySettings {
  incident_nearby: boolean;
  friend_nearby: boolean;
  area_activity: boolean;
  emergency_alert: boolean; // Перемещено из AdminSettings
}

export interface AdminSettings {
  admin_action: boolean;
  // emergency_alert удалено отсюда
}

export interface SocialSettings {
  friend_request: boolean;
  message_received: boolean;
}

interface UserNotificationSettings {
  user_id: string;
  proximity_settings: ProximitySettings;
  admin_settings: AdminSettings;
  social_settings: SocialSettings;
  updated_at: string;
}

class NotificationSettingsService {
  private readonly tableName = 'user_notification_settings';

  /**
   * Get user's notification settings
   */
  async getSettings(userId: string): Promise<NotificationSettings> {
    try {
      const { data, error } = await supabase
        .from(this.tableName)
        .select('proximity_settings, admin_settings, social_settings')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = not found
        throw error;
      }

      // Return default settings if user settings don't exist
      if (!data) {
        return this.getDefaultSettings();
      }

      // Миграция: если emergency_alert находится в admin_settings, переносим в proximity_settings
      let proximitySettings = data.proximity_settings;
      let adminSettings = data.admin_settings;

      // Проверяем нужна ли миграция
      if (adminSettings?.emergency_alert !== undefined && proximitySettings?.emergency_alert === undefined) {
        console.log('Migrating emergency_alert from admin to proximity settings');
        
        // Создаем обновленные настройки
        proximitySettings = {
          ...proximitySettings,
          emergency_alert: adminSettings.emergency_alert
        };

        // Удаляем emergency_alert из admin настроек  
        adminSettings = {
          admin_action: adminSettings.admin_action
        };

        // Сохраняем обновленные настройки
        const { error: updateError } = await supabase
          .from(this.tableName)
          .update({
            proximity_settings: proximitySettings,
            admin_settings: adminSettings,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId);

        if (updateError) {
          console.error('Error migrating emergency_alert setting:', updateError);
        }
      }

      return {
        proximity: proximitySettings,
        admin: adminSettings,
        social: data.social_settings
      };
    } catch (error) {
      console.error('Error fetching notification settings:', error);
      // Return default settings on error
      return this.getDefaultSettings();
    }
  }

  /**
   * Update a specific notification setting
   */
  async updateSetting(userId: string, settingPath: string, enabled: boolean): Promise<void> {
    try {
      const [group, setting] = settingPath.split('.');
      const columnMap = {
        'proximity': 'proximity_settings',
        'admin': 'admin_settings',
        'social': 'social_settings'
      };

      const column = columnMap[group as keyof typeof columnMap];
      if (!column) {
        throw new Error(`Invalid setting group: ${group}`);
      }

      // Get current settings
      const currentSettings = await this.getSettings(userId);
      
      // Update the specific setting
      const updatedGroupSettings = {
        ...currentSettings[group as keyof NotificationSettings],
        [setting]: enabled
      };

      // Upsert the settings
      const { error } = await supabase
        .from(this.tableName)
        .upsert({
          user_id: userId,
          [column]: updatedGroupSettings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (error) {
        throw error;
      }

      console.log(`Updated ${settingPath} to ${enabled} for user ${userId}`);
    } catch (error) {
      console.error('Error updating notification setting:', error);
      throw error;
    }
  }

  /**
   * Update multiple settings at once
   */
  async updateMultipleSettings(userId: string, settings: Partial<NotificationSettings>): Promise<void> {
    try {
      const updateData: any = {
        user_id: userId,
        updated_at: new Date().toISOString()
      };

      if (settings.proximity) {
        updateData.proximity_settings = settings.proximity;
      }
      if (settings.admin) {
        updateData.admin_settings = settings.admin;
      }
      if (settings.social) {
        updateData.social_settings = settings.social;
      }

      const { error } = await supabase
        .from(this.tableName)
        .upsert(updateData, {
          onConflict: 'user_id'
        });

      if (error) {
        throw error;
      }

      console.log(`Updated multiple settings for user ${userId}`);
    } catch (error) {
      console.error('Error updating multiple notification settings:', error);
      throw error;
    }
  }

  /**
   * Reset settings to defaults
   */
  async resetToDefaults(userId: string): Promise<NotificationSettings> {
    try {
      const defaultSettings = this.getDefaultSettings();
      
      await this.updateMultipleSettings(userId, defaultSettings);
      
      return defaultSettings;
    } catch (error) {
      console.error('Error resetting notification settings:', error);
      throw error;
    }
  }

  /**
   * Get default notification settings
   */
  private getDefaultSettings(): NotificationSettings {
    return {
      proximity: {
        incident_nearby: true,
        friend_nearby: false,
        area_activity: true,
        emergency_alert: true
      },
      admin: {
        admin_action: true
      },
      social: {
        friend_request: false,
        message_received: true
      }
    };
  }

  /**
   * Check if specific notification type is enabled
   */
  async isNotificationEnabled(userId: string, settingPath: string): Promise<boolean> {
    try {
      const settings = await this.getSettings(userId);
      const [group, setting] = settingPath.split('.');
      
      return settings[group as keyof NotificationSettings][setting as any] ?? false;
    } catch (error) {
      console.error('Error checking notification setting:', error);
      return false;
    }
  }

  /**
   * Get notification settings for multiple users (admin function)
   */
  async getSettingsForUsers(userIds: string[]): Promise<Record<string, NotificationSettings>> {
    try {
      const { data, error } = await supabase
        .from(this.tableName)
        .select('user_id, proximity_settings, admin_settings, social_settings')
        .in('user_id', userIds);

      if (error) {
        throw error;
      }

      const result: Record<string, NotificationSettings> = {};
      const defaultSettings = this.getDefaultSettings();

      // Add existing settings
      data?.forEach(row => {
        result[row.user_id] = {
          proximity: row.proximity_settings,
          admin: row.admin_settings,
          social: row.social_settings
        };
      });

      // Add default settings for users without settings
      userIds.forEach(userId => {
        if (!result[userId]) {
          result[userId] = defaultSettings;
        }
      });

      return result;
    } catch (error) {
      console.error('Error fetching notification settings for users:', error);
      throw error;
    }
  }
}

export const notificationSettingsService = new NotificationSettingsService(); 