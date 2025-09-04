import "jsr:@supabase/functions-js/edge-runtime.d.ts";

interface NotificationPayload {
  title: string;
  body: string;
  data?: any;
}

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: any;
  priority?: 'default' | 'normal' | 'high';
  sound?: 'default' | null;
  badge?: number;
  channelId?: string;
  categoryId?: string;
  mutableContent?: boolean;
}

interface NotificationRequest {
  notification_id: string;
  user_id: string;
  type: 'incident_nearby' | 'friend_nearby' | 'area_activity' | 'admin_action' | 'system_alert' | 'wanted_person_spotted';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  data: any;
}

// Функция для отправки push уведомления через Expo
async function sendExpoPushNotification(
  expoPushToken: string,
  notification: NotificationPayload,
  priority: string = 'normal'
): Promise<boolean> {
  try {
    const message: ExpoPushMessage = {
      to: expoPushToken,
      title: notification.title,
      body: notification.body,
      data: notification.data,
      priority: mapPriorityToExpo(priority),
      sound: 'default',
      channelId: getChannelId(notification.data?.type || 'default'),
      mutableContent: true
    };

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Expo push error:', response.status, errorText);
      return false;
    }

    const result = await response.json();
    console.log('Expo push result:', result);
    
    return result.data?.[0]?.status === 'ok';
  } catch (error) {
    console.error('Error sending Expo push notification:', error);
    return false;
  }
}

// Маппинг приоритетов на Expo формат
function mapPriorityToExpo(priority: string): 'default' | 'normal' | 'high' {
  switch (priority) {
    case 'urgent': return 'high';
    case 'high': return 'high';
    case 'medium': return 'normal';
    case 'low': return 'default';
    default: return 'normal';
  }
}

// Получение channel ID для Android
function getChannelId(notificationType: string): string {
  switch (notificationType) {
    case 'incident_nearby': return 'proximity-alerts';
    case 'friend_nearby': return 'friend-alerts';
    case 'area_activity': return 'area-alerts';
    case 'admin_action': return 'admin-alerts';
    case 'system_alert': return 'system-alerts';
    case 'wanted_person_spotted': return 'wanted-alerts';
    default: return 'default';
  }
}

// Получение локализованного сообщения
function getLocalizedMessage(
  type: string,
  data: any,
  language: string = 'es'
): { title: string; body: string } {
  switch (type) {
    case 'incident_nearby':
      return {
        title: language === 'en' ? 'Incident Near You' : 'Incidente cerca de ti',
        body: language === 'en' 
          ? `New ${data.incident_type || 'incident'} reported ${data.distance_meters}m from your location`
          : `Nuevo ${data.incident_type || 'incidente'} reportado a ${data.distance_meters}m de tu ubicación`
      };
      
    case 'friend_nearby':
      return {
        title: language === 'en' ? 'Friend Nearby' : 'Amigo cerca',
        body: language === 'en'
          ? `${data.friend_name || 'Your friend'} is ${data.distance_meters}m away from you`
          : `${data.friend_name || 'Tu amigo'} está a ${data.distance_meters}m de ti`
      };
      
    case 'area_activity':
      return {
        title: language === 'en' ? 'High Activity in Your Area' : 'Alta actividad en tu área',
        body: language === 'en'
          ? `${data.incident_count} incidents reported in your area in the last 24h`
          : `${data.incident_count} incidentes reportados en tu zona en las últimas 24h`
      };
      
    case 'admin_action':
      return {
        title: language === 'en' ? 'Admin Action' : 'Acción de moderación',
        body: language === 'en'
          ? `Moderation action: ${data.action_type || 'content updated'}`
          : `Acción de moderación: ${data.action_type || 'contenido actualizado'}`
      };
      
    case 'system_alert':
      return {
        title: language === 'en' ? 'System Alert' : 'Alerta del sistema',
        body: language === 'en'
          ? `System event: ${data.event_type || 'notification'}`
          : `Evento del sistema: ${data.event_type || 'notificación'}`
      };
      
    case 'wanted_person_spotted':
      return {
        title: language === 'en' ? 'Wanted Person Alert' : 'Alerta de persona buscada',
        body: language === 'en'
          ? `Missing person alert in your area: ${data.wanted_person_name || 'Unknown'}`
          : `Alerta de persona buscada en tu área: ${data.wanted_person_name || 'Desconocido'}`
      };
      
    default:
      return {
        title: language === 'en' ? 'RADAR Notification' : 'Notificación RADAR',
        body: language === 'en' ? 'You have a new notification' : 'Tienes una nueva notificación'
      };
  }
}

Deno.serve(async (req: Request) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const requestData: NotificationRequest = await req.json();
    
    // Валидация входных данных
    if (!requestData.user_id || !requestData.title || !requestData.message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Создаем Supabase клиент
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Получаем push токен пользователя
    const { data: pushTokenData, error: tokenError } = await supabase
      .from('push_tokens')
      .select('expo_push_token, preferences')
      .eq('user_id', requestData.user_id)
      .eq('active', true)
      .single();

    if (tokenError || !pushTokenData?.expo_push_token) {
      console.log('No active push token found for user:', requestData.user_id);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'No active push token found',
          sent_to: 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Проверяем настройки уведомлений пользователя
    const preferences = pushTokenData.preferences || {};
    const notificationGroup = getNotificationGroup(requestData.type);
    
    if (preferences[notificationGroup] === false) {
      console.log(`Notifications disabled for group ${notificationGroup} for user:`, requestData.user_id);
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Notification disabled by user preferences',
          sent_to: 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Получаем язык пользователя
    const { data: profileData } = await supabase
      .from('profiles')
      .select('preferred_language')
      .eq('id', requestData.user_id)
      .single();

    const userLanguage = profileData?.preferred_language || 'es';

    // Подготавливаем локализованное сообщение
    const localizedMessage = getLocalizedMessage(
      requestData.type,
      requestData.data,
      userLanguage
    );

    // Формируем notification payload
    const notificationPayload: NotificationPayload = {
      title: localizedMessage.title,
      body: localizedMessage.body,
      data: {
        ...requestData.data,
        notification_id: requestData.notification_id,
        type: requestData.type,
        priority: requestData.priority,
        action_url: requestData.data?.action_url || '/notifications',
        created_at: new Date().toISOString()
      }
    };

    // Отправляем push уведомление
    const success = await sendExpoPushNotification(
      pushTokenData.expo_push_token,
      notificationPayload,
      requestData.priority
    );

    if (success) {
      // Обновляем статистику отправки
      await supabase
        .from('push_notification_stats')
        .upsert({
          user_id: requestData.user_id,
          notification_type: requestData.type,
          sent_at: new Date().toISOString(),
          success: true
        });

      console.log('Push notification sent successfully to user:', requestData.user_id);
    } else {
      // Логируем неудачную отправку
      await supabase
        .from('push_notification_stats')
        .upsert({
          user_id: requestData.user_id,
          notification_type: requestData.type,
          sent_at: new Date().toISOString(),
          success: false,
          error_message: 'Failed to send push notification'
        });
    }

    return new Response(
      JSON.stringify({
        success,
        message: success ? 'Push notification sent successfully' : 'Failed to send push notification',
        sent_to: success ? 1 : 0,
        notification_type: requestData.type,
        user_language: userLanguage
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in proximity/admin notification function:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Internal server error',
        details: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Функция для группировки типов уведомлений
function getNotificationGroup(type: string): string {
  switch (type) {
    case 'incident_nearby':
    case 'area_activity':
      return 'proximity_alerts';
      
    case 'friend_nearby':
      return 'friend_alerts';
      
    case 'admin_action':
    case 'system_alert':
      return 'admin_alerts';
      
    case 'wanted_person_spotted':
      return 'wanted_alerts';
      
    default:
      return 'general';
  }
} 