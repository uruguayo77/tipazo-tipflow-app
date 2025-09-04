import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://yetjflxjxujdhemailxx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlldGpmbHhqeHVqZGhlbWFpbHh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzMjgyODAsImV4cCI6MjA2ODkwNDI4MH0.9NPUrz0RvqPyzcVsEMBp3f213kFZIbJfvmwE_0CtCPo";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function testSupabaseConnection() {
  try {
    console.log('🔍 Тестирую подключение к Supabase...');
    console.log('URL:', SUPABASE_URL);
    console.log('Key:', SUPABASE_PUBLISHABLE_KEY.substring(0, 20) + '...');
    
    // Тест 1: Проверка аутентификации
    console.log('\n🔐 Тест 1: Проверка аутентификации...');
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError) {
      console.log('❌ Ошибка аутентификации:', authError.message);
    } else {
      console.log('✅ Аутентификация работает!');
      console.log('Сессия:', authData.session ? 'Активна' : 'Неактивна');
    }
    
    // Тест 2: Попытка получить список таблиц через SQL
    console.log('\n🏗️ Тест 2: Попытка получить список таблиц...');
    const { data: tablesData, error: tablesError } = await supabase
      .rpc('get_tables_list');
    
    if (tablesError) {
      console.log('❌ Ошибка при получении списка таблиц через RPC:', tablesError.message);
      
      // Попробуем другой способ - через SQL запрос
      console.log('\n🔄 Попытка через SQL запрос...');
      const { data: sqlData, error: sqlError } = await supabase
        .from('pg_tables')
        .select('tablename')
        .eq('schemaname', 'public');
      
      if (sqlError) {
        console.log('❌ Ошибка при SQL запросе:', sqlError.message);
      } else {
        console.log('✅ SQL запрос успешен!');
        console.log('Таблицы:', sqlData.map(t => t.tablename).join(', '));
      }
    } else {
      console.log('✅ Список таблиц получен через RPC!');
      console.log('Таблицы:', tablesData);
    }
    
    // Тест 3: Проверка базовых таблиц auth
    console.log('\n👥 Тест 3: Проверка таблиц аутентификации...');
    try {
      const { data: usersData, error: usersError } = await supabase.auth.admin.listUsers();
      if (usersError) {
        console.log('❌ Ошибка при получении пользователей:', usersError.message);
      } else {
        console.log('✅ Пользователи получены!');
        console.log('Количество пользователей:', usersData.users.length);
      }
    } catch (error) {
      console.log('❌ Ошибка при доступе к admin API:', error.message);
    }
    
    // Тест 4: Проверка storage
    console.log('\n📁 Тест 4: Проверка storage...');
    const { data: bucketsData, error: bucketsError } = await supabase.storage.listBuckets();
    if (bucketsError) {
      console.log('❌ Ошибка при получении buckets:', bucketsError.message);
    } else {
      console.log('✅ Storage работает!');
      console.log('Buckets:', bucketsData.map(b => b.name).join(', '));
    }
    
  } catch (error) {
    console.log('❌ Критическая ошибка:', error.message);
  }
}

testSupabaseConnection();
