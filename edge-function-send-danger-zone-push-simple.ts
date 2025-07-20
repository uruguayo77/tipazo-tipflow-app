// Edge Function: send_danger_zone_push (Simplified)
// Отправляет push-уведомления об опасных зонах через Firebase Cloud Messaging

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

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

// Функция для выполнения SQL запросов к Supabase
async function executeSupabaseQuery(query: string, params: any[] = []) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/execute_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey
    },
    body: JSON.stringify({ query, params })
  });
  
  if (!response.ok) {
    throw new Error(`Supabase query failed: ${response.statusText}`);
  }
  
  return response.json();
}

// Функция для получения данных из таблицы
async function getFromTable(table: string, filters: Record<string, any>, select: string = '*') {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  
  let url = `${supabaseUrl}/rest/v1/${table}?select=${select}`;
  
  // Добавляем фильтры
  Object.entries(filters).forEach(([key, value]) => {
    url += `&${key}=eq.${value}`;
  });
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch from ${table}: ${response.statusText}`);
  }
  
  return response.json();
}

// Функция для вставки данных в таблицу
async function insertIntoTable(table: string, data: any) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseKey}`,
      'apikey': supabaseKey
    },
    body: JSON.stringify(data)
  });
  
  if (!response.ok) {
    throw new Error(`Failed to insert into ${table}: ${response.statusText}`);
  }
  
  return response.json();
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const fcmServerKey = Deno.env.get('FCM_SERVER_KEY');

    // Проверяем наличие необходимых переменных
    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase configuration');
    }

    if (!fcmServerKey) {
      throw new Error('Missing FCM_SERVER_KEY environment variable');
    }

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
          title: 'Zone Alert',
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
    const tokenData = await getFromTable('push_tokens', {
      user_id,
      is_active: true
    }, 'token,device_type');

    if (!tokenData || tokenData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active FCM token found for user' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const fcmToken = tokenData[0].token;

    // Проверяем настройки уведомлений пользователя
    const settingsData = await getFromTable('notification_settings', {
      user_id
    }, 'push_enabled,danger_zone_alerts');

    // Если настройки найдены, проверяем разрешения
    if (settingsData && settingsData.length > 0) {
      const settings = settingsData[0];
      if (!settings.push_enabled || !settings.danger_zone_alerts) {
        return new Response(
          JSON.stringify({ message: 'Push notifications disabled for user' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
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

    // Отправляем push-уведомление через FCM
    const fcmResponse = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${fcmServerKey}`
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

    try {
      await insertIntoTable('push_notification_logs', logEntry);
    } catch (logError) {
      console.error('Failed to log notification:', logError);
      // Продолжаем выполнение, даже если логирование не удалось
    }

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