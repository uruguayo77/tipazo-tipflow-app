import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface UnifiedNotificationRequest {
  user_id: string;
  notification_type: string;
  language?: 'en' | 'es';
  custom_data?: Record<string, any>;
  priority_override?: 'low' | 'medium' | 'high' | 'urgent';
}

interface NotificationTemplate {
  title: string;
  message: string;
  call_to_action: string;
  priority: string;
  icon_emoji: string;
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const { user_id, notification_type, language = 'es', custom_data, priority_override }: UnifiedNotificationRequest = await req.json();

    if (!user_id || !notification_type) {
      return new Response('Missing required fields', { status: 400 });
    }

    // Создаем Supabase клиент
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Получаем унифицированный шаблон из базы данных
    const { data: template, error: templateError } = await supabase
      .rpc('get_unified_notification_text', {
        p_notification_type: notification_type,
        p_language: language
      })
      .single();

    if (templateError || !template) {
      console.error('Template fetch error:', templateError);
      return new Response(`Template not found for type: ${notification_type}`, { status: 404 });
    }

    const notificationTemplate: NotificationTemplate = template;

    // Используем переопределенный приоритет если задан
    const finalPriority = priority_override || notificationTemplate.priority;

    // Формируем данные для push уведомления
    const pushData = {
      title: notificationTemplate.title,
      message: notificationTemplate.message,
      action_url: custom_data?.action_url || '/main',
      notification_type: notification_type,
      icon_emoji: notificationTemplate.icon_emoji,
      call_to_action: notificationTemplate.call_to_action,
      ...custom_data
    };

    // Отправляем push уведомление через Firebase
    const firebaseUrl = 'https://fcm.googleapis.com/fcm/send';
    const serverKey = Deno.env.get('FIREBASE_SERVER_KEY');

    if (!serverKey) {
      return new Response('Firebase server key not configured', { status: 500 });
    }

    // Получаем FCM token пользователя
    const { data: userData, error: userError } = await supabase
      .from('user_settings')
      .select('fcm_token')
      .eq('user_id', user_id)
      .single();

    if (userError || !userData?.fcm_token) {
      console.log(`No FCM token found for user ${user_id}`);
      return new Response('User FCM token not found', { status: 404 });
    }

    // Формируем FCM сообщение
    const fcmMessage = {
      to: userData.fcm_token,
      notification: {
        title: `${notificationTemplate.icon_emoji} ${notificationTemplate.title}`,
        body: notificationTemplate.message,
        sound: finalPriority === 'urgent' ? 'emergency.wav' : 'default',
        priority: finalPriority === 'urgent' ? 'high' : 'normal',
        click_action: 'FLUTTER_NOTIFICATION_CLICK',
        tag: notification_type,
        color: getNotificationColor(finalPriority),
        icon: 'ic_launcher'
      },
      data: {
        ...pushData,
        priority: finalPriority,
        timestamp: new Date().toISOString()
      },
      android: {
        priority: finalPriority === 'urgent' ? 'high' : 'normal',
        notification: {
          channel_id: getNotificationChannel(finalPriority),
          sound: finalPriority === 'urgent' ? 'emergency' : 'default',
          priority: finalPriority === 'urgent' ? 2 : 1,
          visibility: finalPriority === 'urgent' ? 1 : 0
        }
      }
    };

    // Отправляем через FCM
    const fcmResponse = await fetch(firebaseUrl, {
      method: 'POST',
      headers: {
        'Authorization': `key=${serverKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fcmMessage),
    });

    const fcmResult = await fcmResponse.json();

    if (!fcmResponse.ok) {
      console.error('FCM Error:', fcmResult);
      return new Response(`FCM Error: ${fcmResult.error}`, { status: 500 });
    }

    // Логируем отправленное уведомление
    const { error: logError } = await supabase
      .from('notification_logs')
      .insert({
        user_id: user_id,
        notification_type: notification_type,
        title: notificationTemplate.title,
        message: notificationTemplate.message,
        priority: finalPriority,
        language: language,
        fcm_response: fcmResult,
        sent_at: new Date().toISOString()
      });

    if (logError) {
      console.error('Logging error:', logError);
    }

    return new Response(JSON.stringify({
      success: true,
      notification_sent: true,
      template_used: {
        type: notification_type,
        language: language,
        title: notificationTemplate.title,
        priority: finalPriority
      },
      fcm_result: fcmResult
    }), {
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Edge Function Error:', error);
    return new Response(`Internal Server Error: ${error.message}`, { status: 500 });
  }
});

// Вспомогательные функции
function getNotificationColor(priority: string): string {
  switch (priority) {
    case 'urgent': return '#dc2626'; // red-600
    case 'high': return '#ea580c';   // orange-600
    case 'medium': return '#2563eb'; // blue-600
    case 'low': return '#059669';    // emerald-600
    default: return '#6b7280';       // gray-500
  }
}

function getNotificationChannel(priority: string): string {
  switch (priority) {
    case 'urgent': return 'radar_emergency';
    case 'high': return 'radar_alerts';
    case 'medium': return 'radar_updates';
    case 'low': return 'radar_info';
    default: return 'radar_default';
  }
}

/* 
=== ПРИМЕРЫ ИСПОЛЬЗОВАНИЯ ===

// Отправить уведомление об инциденте
POST /functions/v1/unified-notifications
{
  "user_id": "user-uuid",
  "notification_type": "incident_nearby",
  "language": "es",
  "custom_data": {
    "incident_id": "123",
    "location": "Barrio Centro",
    "action_url": "/incidents/123"
  }
}

// Отправить запрос дружбы
POST /functions/v1/unified-notifications
{
  "user_id": "recipient-uuid",
  "notification_type": "friend_request",
  "language": "en",
  "custom_data": {
    "sender_name": "Juan Pérez",
    "sender_id": "sender-uuid",
    "action_url": "/friends"
  }
}

// Экстренное уведомление
POST /functions/v1/unified-notifications
{
  "user_id": "user-uuid",
  "notification_type": "emergency",
  "language": "es",
  "priority_override": "urgent",
  "custom_data": {
    "emergency_type": "police_activity",
    "location": "Plaza Principal"
  }
}

=== РЕЗУЛЬТАТ ===
{
  "success": true,
  "notification_sent": true,
  "template_used": {
    "type": "incident_nearby",
    "language": "es", 
    "title": "Alerta de Seguridad",
    "priority": "high"
  },
  "fcm_result": {
    "success": 1,
    "failure": 0
  }
}
*/ 