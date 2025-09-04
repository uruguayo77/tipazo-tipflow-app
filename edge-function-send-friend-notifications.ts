import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Типы уведомлений для друзей и сообщества
interface NotificationData {
  user_id: string;
  type: 'friend_request' | 'friend_accepted' | 'community_post' | 'community_comment' | 'community_like' | 'system_alert';
  title: string;
  message: string;
  data?: any;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

// Типы push сообщений
interface PushMessage {
  to: string;
  sound: string;
  title: string;
  body: string;
  data?: any;
  priority?: 'default' | 'normal' | 'high';
  badge?: number;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { notifications } = await req.json();
    
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const results = [];

    for (const notification of notifications) {
      try {
        // Получаем push токены пользователя
        const { data: pushTokens, error: tokenError } = await supabase
          .from('user_push_tokens')
          .select('push_token, platform')
          .eq('user_id', notification.user_id)
          .eq('is_active', true);

        if (tokenError) {
          console.error('Error fetching push tokens:', tokenError);
          continue;
        }

        if (!pushTokens || pushTokens.length === 0) {
          console.log(`No push tokens found for user ${notification.user_id}`);
          results.push({ 
            user_id: notification.user_id, 
            success: false, 
            reason: 'no_tokens' 
          });
          continue;
        }

        // Подготавливаем сообщение на основе типа уведомления
        const pushMessage = preparePushMessage(notification);
        
        // Отправляем push уведомления для каждого токена
        const pushPromises = pushTokens.map(async (tokenData) => {
          return sendPushNotification(pushMessage, tokenData.push_token, tokenData.platform);
        });

        const pushResults = await Promise.allSettled(pushPromises);
        const successCount = pushResults.filter(result => result.status === 'fulfilled').length;

        // Обновляем статус отправки в базе данных
        if (successCount > 0) {
          await supabase
            .from('notifications')
            .update({ 
              sent_push: true, 
              push_sent_at: new Date().toISOString() 
            })
            .eq('user_id', notification.user_id)
            .eq('type', notification.type)
            .is('push_sent_at', null);
        }

        results.push({
          user_id: notification.user_id,
          success: successCount > 0,
          tokens_count: pushTokens.length,
          successful_sends: successCount
        });

      } catch (error) {
        console.error('Error processing notification:', error);
        results.push({
          user_id: notification.user_id,
          success: false,
          error: error.message
        });
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        processed: notifications.length,
        results 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});

function preparePushMessage(notification: NotificationData): PushMessage {
  let sound = 'default';
  let priority = 'normal';
  
  // Настраиваем звук и приоритет в зависимости от типа
  switch (notification.type) {
    case 'friend_request':
      sound = 'friend_request_sound.wav';
      priority = 'normal';
      break;
    case 'friend_accepted':
      sound = 'friend_accepted_sound.wav';
      priority = 'normal';
      break;
    case 'community_comment':
      sound = 'comment_sound.wav';
      priority = 'normal';
      break;
    case 'community_like':
      sound = 'like_sound.wav';
      priority = 'normal';
      break;
    case 'system_alert':
      sound = 'alert_sound.wav';
      priority = 'high';
      break;
    default:
      sound = 'default';
      priority = 'normal';
  }

  return {
    to: '', // Will be set per token
    sound: sound,
    title: notification.title,
    body: notification.message,
    data: {
      type: notification.type,
      ...notification.data
    },
    priority: priority as 'default' | 'normal' | 'high',
    badge: 1
  };
}

async function sendPushNotification(
  message: PushMessage, 
  pushToken: string, 
  platform: string
): Promise<boolean> {
  try {
    const messageWithToken = { ...message, to: pushToken };
    
    // Используем Expo Push API
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messageWithToken),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Push notification failed:', errorText);
      return false;
    }

    const result = await response.json();
    console.log('Push notification sent successfully:', result);
    return true;

  } catch (error) {
    console.error('Error sending push notification:', error);
    return false;
  }
}

// Экспортируем для тестирования (опционально)
export { preparePushMessage, sendPushNotification }; 