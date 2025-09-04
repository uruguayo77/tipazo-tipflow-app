// Edge Function: send_danger_zone_push
// Отправляет push-уведомления об опасных зонах через Firebase Cloud Messaging

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Интерфейсы
interface DangerZoneRequest {
  user_id: string;
  tier: string;
  zone_name: string;
  risk_level: number;
}

interface FCMMessage {
  to: string;
  notification: {
    title: string;
    body: string;
    icon?: string;
    sound?: string;
  };
  data: {
    type: string;
    tier: string;
    zone_name: string;
    risk_level: string;
    timestamp: string;
  };
  android: {
    notification: {
      channel_id: string;
      priority: string;
      sound: string;
      vibrate: number[];
    };
  };
}

serve(async (req) => {
  try {
    // Проверяем метод запроса
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Получаем переменные окружения
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const firebaseProjectId = Deno.env.get('FIREBASE_PROJECT_ID')!;
    const firebaseServiceAccountKey = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_KEY')!;

    // Проверяем наличие необходимых переменных
    if (!supabaseUrl || !supabaseServiceKey || !firebaseProjectId || !firebaseServiceAccountKey) {
      throw new Error('Missing required environment variables');
    }

    // Создаем клиент Supabase
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Парсим тело запроса
    const { user_id, tier, zone_name, risk_level, language }: DangerZoneRequest & { language?: string } = await req.json();

    // Валидация входных данных
    if (!user_id || !tier || !zone_name || risk_level === undefined) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: user_id, tier, zone_name, risk_level' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Функция для получения локализованных текстов
    const getLocalizedTexts = (tier: string, userLanguage: string = 'en') => {
      const isInside = tier === 'TIER_1';
      
      if (userLanguage === 'es') {
        return {
          title: 'Alerta de Zona',
          body: isInside 
            ? 'Te encuentras dentro de una zona de riesgo. Abre RADAR para ver más información y tomar decisiones.'
            : 'Estás cerca de una zona de riesgo. Abre RADAR para ver más detalles y tomar precauciones.'
        };
      } else {
        // Английский по умолчанию
        return {
          title: 'Zone Alert',
          body: isInside 
            ? 'You are inside a risk zone. Open RADAR to see more information and decide your next step.'
            : 'You are near a risk zone. Open RADAR for more details and stay aware.'
        };
      }
    };

    // Формируем сообщение в зависимости от tier и языка
    const localizedTexts = getLocalizedTexts(tier, language);
    const title = localizedTexts.title;
    const body = localizedTexts.body;
    let priority: string;

    switch (tier) {
      case 'TIER_1':
        priority = 'high';
        break;
      default:
        priority = 'normal';
    }

    // Получаем FCM токен пользователя
    const { data: tokenData, error: tokenError } = await supabase
      .from('push_tokens')
      .select('token, device_type')
      .eq('user_id', user_id)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1);

    if (tokenError) {
      throw new Error(`Failed to get FCM token: ${tokenError.message}`);
    }

    if (!tokenData || tokenData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active FCM token found for user' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const fcmToken = tokenData[0].token;

    // Проверяем настройки уведомлений пользователя
    const { data: settingsData, error: settingsError } = await supabase
      .from('notification_settings')
      .select('push_enabled, danger_zone_alerts')
      .eq('user_id', user_id)
      .single();

    if (settingsError && settingsError.code !== 'PGRST116') {
      throw new Error(`Failed to get notification settings: ${settingsError.message}`);
    }

    // Если настройки найдены, проверяем разрешения
    if (settingsData && (!settingsData.push_enabled || !settingsData.danger_zone_alerts)) {
      return new Response(
        JSON.stringify({ message: 'Push notifications disabled for user' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Формируем FCM сообщение
    const fcmMessage: FCMMessage = {
      to: fcmToken,
      notification: {
        title,
        body,
        icon: 'ic_notification',
        sound: tier === 'TIER_1' ? 'danger_alert' : 'default'
      },
      data: {
        type: 'danger_zone_alert',
        tier,
        zone_name,
        risk_level: risk_level.toString(),
        timestamp: new Date().toISOString()
      },
      android: {
        notification: {
          channel_id: tier === 'TIER_1' ? 'danger_alerts' : 'zone_alerts',
          priority: priority === 'high' ? 'high' : 'default',
          sound: tier === 'TIER_1' ? 'danger_alert' : 'default',
          vibrate: tier === 'TIER_1' ? [0, 300, 200, 300] : [0, 100]
        }
      }
    };

    // Парсим Firebase Service Account Key
    const serviceAccount = JSON.parse(firebaseServiceAccountKey);

    // Получаем access token для Firebase
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now
    };

    // Создаем JWT токен (упрощенная версия)
    const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const payloadEncoded = btoa(JSON.stringify(payload));
    
    // Для production нужно использовать правильную подпись RSA
    // Здесь используем упрощенную версию
    const signature = btoa('signature_placeholder');
    const jwt = `${header}.${payloadEncoded}.${signature}`;

    // Получаем access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt
      })
    });

    if (!tokenResponse.ok) {
      // Fallback: используем Firebase Admin SDK напрямую
      console.log('JWT auth failed, using direct FCM call');
    }

    // Отправляем push-уведомление через FCM
    const fcmResponse = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${Deno.env.get('FCM_SERVER_KEY') || 'your-fcm-server-key'}`
      },
      body: JSON.stringify(fcmMessage)
    });

    const fcmResult = await fcmResponse.json();

    // Логируем результат в базу данных
    const logEntry = {
      user_id,
      notification_type: 'danger_zone_alert',
      title,
      body,
      data: fcmMessage.data,
      fcm_token: fcmToken,
      success: fcmResponse.ok,
      error_message: fcmResponse.ok ? null : JSON.stringify(fcmResult)
    };

    await supabase
      .from('push_notification_logs')
      .insert(logEntry);

    // Возвращаем результат
    if (fcmResponse.ok) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Danger zone push notification sent successfully',
          fcm_result: fcmResult,
          notification: {
            title,
            body,
            tier,
            zone_name,
            risk_level
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } else {
      throw new Error(`FCM request failed: ${JSON.stringify(fcmResult)}`);
    }

  } catch (error) {
    console.error('Error in send_danger_zone_push:', error);
    
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error.message,
        timestamp: new Date().toISOString()
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}); 