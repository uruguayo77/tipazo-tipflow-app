// Edge Function: send_danger_zone_push_simple
// Упрощенная версия с унифицированными сообщениями

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Интерфейсы
interface DangerZoneRequest {
  user_id: string;
  tier: string; // 'TIER_1' = inside, 'TIER_2' = nearby, 'TIER_EXIT' = exited
  risk_level?: number;
  language?: string;
}

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Получаем переменные окружения
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const fcmServerKey = Deno.env.get('FCM_SERVER_KEY')!;

    if (!supabaseUrl || !supabaseServiceKey || !fcmServerKey) {
      throw new Error('Missing required environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Парсим запрос
    const { user_id, tier, language = 'en' }: DangerZoneRequest = await req.json();

    if (!user_id || !tier) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: user_id, tier' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Функция для получения унифицированных текстов
    const getUnifiedTexts = (tier: string, userLanguage: string) => {
      if (tier === 'TIER_EXIT') {
        return userLanguage === 'es' 
          ? {
              title: 'Actualización de Seguridad',
              body: 'Has salido de la zona de riesgo. Mantente seguro y mantén RADAR abierto para monitoreo continuo.'
            }
          : {
              title: 'Safety Update',
              body: 'You have left the risk zone. Stay safe and keep RADAR open for continued monitoring.'
            };
      } else if (tier === 'TIER_1') {
        // Inside zone
        return userLanguage === 'es' 
          ? {
              title: 'Alerta de Zona',
              body: 'Te encuentras dentro de una zona de riesgo. Abre RADAR para ver más información y tomar decisiones.'
            }
          : {
              title: 'Zone Alert',
              body: 'You are inside a risk zone. Open RADAR to see more information and decide your next step.'
            };
      } else {
        // Near zone (TIER_2 or other)
        return userLanguage === 'es' 
          ? {
              title: 'Alerta de Zona',
              body: 'Estás cerca de una zona de riesgo. Abre RADAR para ver más detalles y tomar precauciones.'
            }
          : {
              title: 'Zone Alert',
              body: 'You are near a risk zone. Open RADAR for more details and stay aware.'
            };
      }
    };

    const texts = getUnifiedTexts(tier, language);

    // Получаем FCM токен пользователя
    const { data: tokenData, error: tokenError } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', user_id)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1);

    if (tokenError || !tokenData || tokenData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No active FCM token found for user' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const fcmToken = tokenData[0].token;

    // Формируем FCM сообщение
    const fcmMessage = {
      to: fcmToken,
      notification: {
        title: texts.title,
        body: texts.body,
        icon: 'ic_notification',
        sound: tier === 'TIER_1' ? 'danger_alert' : 'default'
      },
      data: {
        type: 'danger_zone_alert',
        tier,
        timestamp: new Date().toISOString()
      },
      android: {
        notification: {
          channel_id: tier === 'TIER_1' ? 'danger_alerts' : 'zone_alerts',
          priority: tier === 'TIER_1' ? 'high' : 'default',
          sound: tier === 'TIER_1' ? 'danger_alert' : 'default',
          vibrate: tier === 'TIER_1' ? [0, 300, 200, 300] : [0, 100]
        }
      }
    };

    // Отправляем через FCM
    const fcmResponse = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${fcmServerKey}`
      },
      body: JSON.stringify(fcmMessage)
    });

    const fcmResult = await fcmResponse.json();

    // Логируем результат
    await supabase
      .from('push_notification_logs')
      .insert({
        user_id,
        notification_type: 'danger_zone_alert',
        title: texts.title,
        body: texts.body,
        success: fcmResponse.ok,
        error_message: fcmResponse.ok ? null : JSON.stringify(fcmResult)
      });

    if (fcmResponse.ok) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Unified danger zone notification sent successfully',
          notification: texts
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } else {
      throw new Error(`FCM request failed: ${JSON.stringify(fcmResult)}`);
    }

  } catch (error) {
    console.error('Error in send_danger_zone_push_simple:', error);
    
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error.message
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}); 