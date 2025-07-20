// Минимальная Edge Function для тестирования push-уведомлений
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Получаем данные из запроса
    const { user_id, tier, zone_name, risk_level } = await req.json();

    // Валидация
    if (!user_id || !tier || !zone_name || risk_level === undefined) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Получаем переменные окружения
    const fcmServerKey = Deno.env.get('FCM_SERVER_KEY');
    
    if (!fcmServerKey) {
      return new Response(
        JSON.stringify({ error: 'FCM_SERVER_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Хардкодим FCM токен для тестирования (замените на реальный)
    const testFcmToken = "cp0bdPKoQBe89xMa6SddBCb6CfTlDmXxg6dVTBnWRQM";

    // Формируем сообщение
    const title = tier === 'TIER_1' ? '🚨 DANGER ZONE ALERT' : '⚠️ Zone Alert';
    const body = `${zone_name} - Risk level: ${risk_level}/10`;

    // FCM сообщение
    const fcmMessage = {
      to: testFcmToken,
      notification: {
        title,
        body,
        icon: 'ic_notification',
        sound: 'default'
      },
      data: {
        type: 'danger_zone_alert',
        tier,
        zone_name,
        risk_level: risk_level.toString(),
        timestamp: new Date().toISOString()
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

    // Возвращаем результат
    return new Response(
      JSON.stringify({
        success: fcmResponse.ok,
        message: fcmResponse.ok ? 'Push notification sent successfully' : 'Failed to send push notification',
        fcm_result: fcmResult,
        test_data: {
          user_id,
          tier,
          zone_name,
          risk_level,
          fcm_token_used: testFcmToken.substring(0, 20) + '...'
        }
      }),
      { status: fcmResponse.ok ? 200 : 500, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    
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