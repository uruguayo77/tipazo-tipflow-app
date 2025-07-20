import { Capacitor } from '@capacitor/core';

const APP_INSTALL_KEY = 'app_installation_id';
const APP_INSTALL_TIMESTAMP = 'app_installation_timestamp';

export class AppInstallationDetector {
  private static instance: AppInstallationDetector;
  
  static getInstance(): AppInstallationDetector {
    if (!AppInstallationDetector.instance) {
      AppInstallationDetector.instance = new AppInstallationDetector();
    }
    return AppInstallationDetector.instance;
  }

  /**
   * Checks if this is a fresh installation or reinstallation
   * Returns true if the app was reinstalled
   */
  async checkAndUpdateInstallation(): Promise<boolean> {
    try {
      // Only check on native platforms
      if (!Capacitor.isNativePlatform()) {
        return false;
      }

      // Create a unique installation ID using timestamp and random value
      const currentInstallId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Check if we have a stored installation ID
      const storedInstallId = localStorage.getItem(APP_INSTALL_KEY);
      const storedTimestamp = localStorage.getItem(APP_INSTALL_TIMESTAMP);
      
      // If no stored ID, this is a fresh install or reinstall
      if (!storedInstallId) {
        console.log('🔄 Fresh installation detected');
        localStorage.setItem(APP_INSTALL_KEY, currentInstallId);
        localStorage.setItem(APP_INSTALL_TIMESTAMP, Date.now().toString());
        return true;
      }
      
      // Check if the app data was cleared (reinstall scenario)
      // We'll use multiple indicators to detect reinstallation
      const indicators = {
        hasUserData: localStorage.getItem('user_id') !== null,
        hasAuthToken: localStorage.getItem('supabase.auth.token') !== null,
        hasOnboardingData: this.hasAnyOnboardingData(),
        hasPushToken: localStorage.getItem('last_fcm_token') !== null
      };
      
      // If we have an install ID but no other data, it's likely a reinstall
      const isReinstall = !indicators.hasUserData && 
                         !indicators.hasAuthToken && 
                         !indicators.hasOnboardingData &&
                         !indicators.hasPushToken;
      
      if (isReinstall) {
        console.log('🔄 App reinstallation detected - clearing old data');
        // Update installation ID and timestamp
        localStorage.setItem(APP_INSTALL_KEY, currentInstallId);
        localStorage.setItem(APP_INSTALL_TIMESTAMP, Date.now().toString());
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error checking app installation:', error);
      return false;
    }
  }

  /**
   * Clears all user-specific data on reinstallation
   */
  clearUserDataOnReinstall(userId?: string): void {
    console.log('🧹 Clearing user data for reinstallation');
    
    // Clear user-specific keys
    const keysToRemove = [
      'last_fcm_token',
      'push_token_timestamp',
      'geolocation_granted',
      'notifications_granted',
      'user_location',
      'app_features_initialized'
    ];
    
    // Clear user-prefixed keys if userId is provided
    if (userId) {
      const userKeys = [
        `${userId}_onboarding_completed`,
        `${userId}_onboarding_skipped`,
        `${userId}_onboarding_shown`,
        `${userId}_geolocation_permission_status`,
        `${userId}_notification_permission_status`
      ];
      keysToRemove.push(...userKeys);
    }
    
    // Clear all keys
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });
    
    // Clear all keys that might contain user data
    const allKeys = Object.keys(localStorage);
    allKeys.forEach(key => {
      if (key.includes('_onboarding_') || 
          key.includes('_permission_') ||
          key.includes('fcm_token') ||
          key.includes('push_token')) {
        localStorage.removeItem(key);
      }
    });
  }

  /**
   * Marks that push token needs regeneration
   */
  markTokenForRegeneration(): void {
    localStorage.setItem('force_token_regeneration', 'true');
    localStorage.removeItem('last_fcm_token');
    localStorage.removeItem('push_token_timestamp');
  }

  /**
   * Checks if token regeneration is needed
   */
  needsTokenRegeneration(): boolean {
    return localStorage.getItem('force_token_regeneration') === 'true';
  }

  /**
   * Clears token regeneration flag
   */
  clearTokenRegenerationFlag(): void {
    localStorage.removeItem('force_token_regeneration');
  }

  /**
   * Saves the current FCM token for comparison
   */
  saveCurrentToken(token: string): void {
    localStorage.setItem('last_fcm_token', token);
    localStorage.setItem('push_token_timestamp', Date.now().toString());
  }

  /**
   * Gets the last saved FCM token
   */
  getLastToken(): string | null {
    return localStorage.getItem('last_fcm_token');
  }

  private hasAnyOnboardingData(): boolean {
    const keys = Object.keys(localStorage);
    return keys.some(key => 
      key.includes('onboarding_completed') || 
      key.includes('onboarding_skipped') ||
      key.includes('onboarding_shown')
    );
  }
}