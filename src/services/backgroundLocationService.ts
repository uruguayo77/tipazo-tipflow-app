import { Capacitor } from '@capacitor/core';
import { supabase } from '../integrations/supabase/client';
import { getCurrentUserId } from './authService';
import { DangerZoneMonitoringService } from './dangerZoneMonitoringService';

import { requestNotificationPermission } from './pushNotificationService';

const dangerZoneService = DangerZoneMonitoringService.getInstance();

let BackgroundGeolocation;
const initBackgroundGeolocation = async () => {
  if (Capacitor.isNativePlatform()) {
    try {
      const moduleBase = '@capacitor-community/';
      const moduleName = 'background-geolocation';
      const modulePath = moduleBase + moduleName;
      const module = await import(/* @vite-ignore */ modulePath);
      BackgroundGeolocation = module.BackgroundGeolocation;
    } catch (error) {
      console.log('Background geolocation not available:', error);
    }
  }
};

export async function startBackgroundTracking(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    console.log('Background tracking is only available on native platforms');
    return;
  }
  
  // Инициализируем BackgroundGeolocation
  await initBackgroundGeolocation();
  
  if (!BackgroundGeolocation) {
    console.log('Background geolocation not available');
    return;
  }
  
  try {
    const config = {
      desiredAccuracy: BackgroundGeolocation.DESIRED_ACCURACY_HIGH,
      stationaryRadius: 50,
      distanceFilter: 100,
      notificationTitle: 'RADAR Background Location',
      notificationText: 'Enabled',
      debug: true, // Sound/vibrate on events (dev only)
      interval: 300000, // 5 min
      fastestInterval: 120000, // 2 min
      activitiesInterval: 10000,
    };

    await BackgroundGeolocation.configure(config);

    BackgroundGeolocation.on('location', async (location) => {
      console.log('Background location update:', location);
      const userId = await getCurrentUserId();
      if (!userId) return;

      const position = { latitude: location.latitude, longitude: location.longitude };

      // Update Supabase with last location only (FCM tokens handled by PushNotificationService)
      await supabase
        .from('user_locations')
        .upsert({
          user_id: userId,
          last_location: `POINT(${location.longitude} ${location.latitude})`,
          updated_at: new Date().toISOString(),
        });

      // Запускаем мониторинг опасных зон
      dangerZoneService.updateUserLocation({
        lat: position.latitude,
        lng: position.longitude
      });
    });

    await BackgroundGeolocation.start();

    // Request battery optimization ignore (Android only)
    if (Capacitor.getPlatform() === 'android') {
      await BackgroundGeolocation.requestIgnoreBatteryOptimizations();
    }

    console.log('Background tracking started');
  } catch (error) {
    console.error('Error starting background tracking:', error);
  }
}

export async function stopBackgroundTracking(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  
  // Проверяем, что BackgroundGeolocation доступен
  if (!BackgroundGeolocation) {
    console.log('BackgroundGeolocation not available, skipping stop');
    return;
  }
  
  try {
    await BackgroundGeolocation.stop();
    console.log('Background tracking stopped');
  } catch (error) {
    console.error('Error stopping background tracking:', error);
  }
}

// Add more handlers if needed (e.g., on 'error', 'authorization')
if (Capacitor.isNativePlatform()) {
  (async () => {
    await initBackgroundGeolocation();
    if (!BackgroundGeolocation) return;

    BackgroundGeolocation.on('error', (error) => {
      console.error('BackgroundGeolocation error:', error);
    });

    BackgroundGeolocation.on('authorization', (status) => {
      console.log('Authorization status:', status);
      if (status !== BackgroundGeolocation.AUTHORIZATION_STATUS_GRANTED) {
        BackgroundGeolocation.openSettings();
      }
    });
  })();
}

// Mock for web testing
if (!Capacitor.isNativePlatform()) {
  (window as any).simulateLocation = async (lat: number, lng: number) => {
    const position = { latitude: lat, longitude: lng };
    // Simulate location update
    const userId = await getCurrentUserId();
    if (!userId) return;

    await supabase
      .from('user_locations')
      .upsert({
        user_id: userId,
        last_location: `POINT(${lng} ${lat})`,
        updated_at: new Date().toISOString(),
      });

    // Обновляем позицию в системе мониторинга опасных зон
    dangerZoneService.updateUserLocation({ lat, lng });
    
    console.log('Mock location simulated:', { latitude: lat, longitude: lng });
  };
} 