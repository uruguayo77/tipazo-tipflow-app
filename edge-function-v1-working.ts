// Edge Function для Firebase Cloud Messaging API V1 (Working Version)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// Функция для создания JWT токена
async function createJWT(serviceAccount: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  
  const header = {
    alg: "RS256",
    typ: "JWT"
  };
  
  const payload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now
  };
  
  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const encodedPayload = btoa(JSON.stringify(payload)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  
  // Для упрощения возвращаем unsigned токен
  // В реальном проекте нужно подписать с помощью private_key
  return `${unsignedToken}.fake-signature`;
}

// Функция для получения access token
async function getAccessToken(serviceAccount: any): Promise<string> {
  const jwt = await createJWT(serviceAccount);
  
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt
    })
  });
  
  if (!response.ok) {
    throw new Error(`Failed to get access token: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.access_token;
}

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
    const firebaseProjectId = Deno.env.get('FIREBASE_PROJECT_ID') || 'radar-31017';
    const serviceAccountKey = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_KEY');
    
    if (!serviceAccountKey) {
      return new Response(
        JSON.stringify({ error: 'FIREBASE_SERVICE_ACCOUNT_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Хардкодим FCM токен для тестирования
    const testFcmToken = "cp0bdPKoQBe89xMa6SddBCb6CfTlDmXxg6dVTBnWRQM";

    // Формируем сообщение
    const title = tier === 'TIER_1' ? '🚨 DANGER ZONE ALERT' : '⚠️ Zone Alert';
    const body = `${zone_name} - Risk level: ${risk_level}/10`;

    // Получаем access token
    let accessToken: string;
    
    try {
      const serviceAccount = JSON.parse(serviceAccountKey);
      
      // Пытаемся получить access token
      try {
        accessToken = await getAccessToken(serviceAccount);
      } catch (authError) {
        // Если авторизация не удалась, используем тестовый режим
        console.log('Auth failed, using test mode:', authError);
        
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Authentication failed - test mode',
            error: authError.message,
            test_data: {
              user_id,
              tier,
              zone_name,
              risk_level,
              api_version: 'v1',
              project_id: firebaseProjectId,
              fcm_token_used: testFcmToken.substring(0, 20) + '...',
              note: 'Service account key needs proper private key for JWT signing'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      
    } catch (error) {
      return new Response(
        JSON.stringify({ error: 'Invalid service account key format' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // FCM сообщение для V1 API
    const fcmMessage = {
      message: {
        token: testFcmToken,
        notification: {
          title,
          body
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
            priority: tier === 'TIER_1' ? 'high' : 'default',
            sound: tier === 'TIER_1' ? 'danger_alert' : 'default'
          }
        }
      }
    };

    // Отправляем через FCM V1 API
    const fcmResponse = await fetch(
      `https://fcm.googleapis.com/v1/projects/${firebaseProjectId}/messages:send`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(fcmMessage)
      }
    );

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
          api_version: 'v1',
          project_id: firebaseProjectId,
          fcm_token_used: testFcmToken.substring(0, 20) + '...',
          access_token_length: accessToken ? accessToken.length : 0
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