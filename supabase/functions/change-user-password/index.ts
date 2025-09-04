import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface ChangePasswordRequest {
  email: string;
  newPassword: string;
  adminToken?: string; // Для дополнительной проверки
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const { email, newPassword, adminToken }: ChangePasswordRequest = await req.json()

    if (!email || !newPassword) {
      return new Response(JSON.stringify({
        error: 'Missing required fields: email, newPassword'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Проверяем силу пароля
    if (newPassword.length < 8) {
      return new Response(JSON.stringify({
        error: 'Password must be at least 8 characters long'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Создаем Supabase клиент с service role key для admin доступа
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Находим пользователя по email
    const { data: userData, error: findError } = await supabase.auth.admin.getUserByEmail(email)

    if (findError || !userData) {
      console.error('User not found:', findError)
      return new Response(JSON.stringify({
        error: 'User not found',
        details: findError?.message
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Изменяем пароль
    const { data, error } = await supabase.auth.admin.updateUserById(userData.id, {
      password: newPassword
    })

    if (error) {
      console.error('Password update error:', error)
      return new Response(JSON.stringify({
        error: 'Failed to update password',
        details: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log(`✅ Password updated successfully for user: ${email}`)

    return new Response(JSON.stringify({
      success: true,
      message: 'Password updated successfully',
      userId: userData.id,
      email: email
    }), {
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Edge Function Error:', error)
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})