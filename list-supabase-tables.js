import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://yetjflxjxujdhemailxx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlldGpmbHhqeHVqZGhlbWFpbHh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzMjgyODAsImV4cCI6MjA2ODkwNDI4MH0.9NPUrz0RvqPyzcVsEMBp3f213kFZIbJfvmwE_0CtCPo";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function listSupabaseTables() {
  try {
    console.log('🔍 Получаю список таблиц из Supabase...');
    
    // Попытка 1: Через стандартный SQL запрос
    const { data: tables1, error: error1 } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public');
    
    if (!error1 && tables1) {
      console.log('✅ Таблицы получены через information_schema:');
      tables1.forEach(table => console.log(`  - ${table.table_name}`));
      return;
    }
    
    // Попытка 2: Через pg_tables
    const { data: tables2, error: error2 } = await supabase
      .from('pg_tables')
      .select('tablename')
      .eq('schemaname', 'public');
    
    if (!error2 && tables2) {
      console.log('✅ Таблицы получены через pg_tables:');
      tables2.forEach(table => console.log(`  - ${table.tablename}`));
      return;
    }
    
    // Попытка 3: Через pg_catalog
    const { data: tables3, error: error3 } = await supabase
      .from('pg_catalog.pg_tables')
      .select('tablename')
      .eq('schemaname', 'public');
    
    if (!error3 && tables3) {
      console.log('✅ Таблицы получены через pg_catalog:');
      tables3.forEach(table => console.log(`  - ${table.tablename}`));
      return;
    }
    
    // Попытка 4: Через RPC функцию
    const { data: tables4, error: error4 } = await supabase
      .rpc('get_tables');
    
    if (!error4 && tables4) {
      console.log('✅ Таблицы получены через RPC:');
      console.log(tables4);
      return;
    }
    
    // Если ничего не сработало, попробуем простые запросы к известным таблицам
    console.log('🔄 Пробую определить таблицы через тестовые запросы...');
    
    const testTables = [
      'profiles', 'users', 'incidents', 'community_reports', 
      'community_threads', 'community_messages', 'user_roles',
      'wanted_persons', 'incident_comments', 'notifications',
      'barrios', 'danger_zones', 'user_xp', 'badges'
    ];
    
    const existingTables = [];
    
    for (const tableName of testTables) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (!error) {
          existingTables.push(tableName);
        }
      } catch (e) {
        // Таблица не существует
      }
    }
    
    if (existingTables.length > 0) {
      console.log('✅ Найденные таблицы:');
      existingTables.forEach(table => console.log(`  - ${table}`));
    } else {
      console.log('❌ Не удалось найти существующие таблицы');
      console.log('Возможно, миграции не были применены');
    }
    
  } catch (error) {
    console.log('❌ Ошибка при получении списка таблиц:', error.message);
  }
}

listSupabaseTables();
