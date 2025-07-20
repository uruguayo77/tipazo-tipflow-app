import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const TestXP: React.FC = () => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testUserXP = async () => {
    setLoading(true);
    console.log('🧪 Testing user_xp access...');
    
    try {
      // Тест 1: Получить все записи из user_xp
      const { data: allXP, error: allError } = await supabase
        .from('user_xp')
        .select('*')
        .limit(5);
      
      console.log('📊 All XP data:', { allXP, allError });
      
      // Тест 2: Получить текущего пользователя
      const { data: { user } } = await supabase.auth.getUser();
      console.log('👤 Current user:', user?.id);
      
      // Тест 3: Попробовать получить XP текущего пользователя
      if (user?.id) {
        const { data: myXP, error: myError } = await supabase
          .from('user_xp')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        
        console.log('🎯 My XP data:', { myXP, myError });
        
        setResult({
          allXP,
          allError: allError?.message,
          myXP,
          myError: myError?.message,
          userId: user.id
        });
      }
      
    } catch (err) {
      console.error('💥 Test error:', err);
      setResult({ error: err });
    }
    
    setLoading(false);
  };

  useEffect(() => {
    testUserXP();
  }, []);

  return (
    <div style={{ 
      position: 'fixed', 
      top: '10px', 
      right: '10px', 
      background: 'black', 
      color: 'white', 
      padding: '10px', 
      borderRadius: '5px',
      fontSize: '12px',
      maxWidth: '300px',
      zIndex: 9999
    }}>
      <h3>🧪 XP Test</h3>
      {loading ? (
        <p>Loading...</p>
      ) : (
        <pre>{JSON.stringify(result, null, 2)}</pre>
      )}
      <button onClick={testUserXP}>🔄 Retry</button>
    </div>
  );
};

export default TestXP; 