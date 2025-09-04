// Скрипт для проверки пользователя bb@bbbbb.cc
import { createClient } from '@supabase/supabase-js';

// Используйте ваши реальные credentials
const supabaseUrl = 'https://yetjflxjxujdhemailxx.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'ваш-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUser() {
  try {
    console.log('🔍 Проверяем пользователя bb@bbbbb.cc...');

    // Проверяем через admin API
    const { data: users, error } = await supabase.auth.admin.listUsers();

    if (error) {
      console.error('❌ Ошибка при получении списка пользователей:', error);
      return;
    }

    const user = users.users.find(u => u.email === 'bb@bbbbb.cc');

    if (user) {
      console.log('✅ Пользователь найден:');
      console.log('   ID:', user.id);
      console.log('   Email:', user.email);
      console.log('   Email подтвержден:', user.email_confirmed_at ? 'Да' : 'Нет');
      console.log('   Создан:', user.created_at);
      console.log('   Последнее обновление:', user.updated_at);

      // Пытаемся изменить пароль
      console.log('\n🔄 Пытаемся изменить пароль...');
      const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
        password: 'Asdqwe1@'
      });

      if (updateError) {
        console.error('❌ Ошибка при изменении пароля:', updateError);
      } else {
        console.log('✅ Пароль успешно изменен!');
        console.log('🔑 Новый пароль: Asdqwe1@');
      }
    } else {
      console.log('❌ Пользователь bb@bbbbb.cc не найден');

      // Предлагаем создать пользователя
      console.log('\n🔄 Создаем нового пользователя...');
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: 'bb@bbbbb.cc',
        password: 'Asdqwe1@',
        email_confirm: true
      });

      if (createError) {
        console.error('❌ Ошибка при создании пользователя:', createError);
      } else {
        console.log('✅ Пользователь создан успешно!');
        console.log('   ID:', newUser.user.id);
        console.log('   Email:', newUser.user.email);
        console.log('🔑 Пароль: Asdqwe1@');
      }
    }

  } catch (error) {
    console.error('❌ Неожиданная ошибка:', error);
  }
}

checkUser();