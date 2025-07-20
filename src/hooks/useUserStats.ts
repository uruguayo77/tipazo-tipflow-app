import { useState, useEffect } from 'react';
import { supabase } from '../integrations/supabase/client';
import { XPService } from '../services/xpService';

export interface UserStats {
  level: number;
  total_xp: number;
  total_reports: number;
  total_messages: number;
}

console.log('🌟 useUserStats module loaded');

export const useUserStats = (userId: string | undefined) => {
  console.log('🎯 useUserStats called with userId:', userId);
  
  const [stats, setStats] = useState<UserStats>({
    level: 1,
    total_xp: 0,
    total_reports: 0,
    total_messages: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('🚀 useUserStats effect triggered for userId:', userId);
    
    if (!userId) {
      console.log('❌ No userId provided');
      setLoading(false);
      return;
    }

    const fetchUserStats = async () => {
      try {
        console.log('🔍 Starting fetchUserStats for user:', userId);
        setLoading(true);
        setError(null);

        // Используем XPService как в ProfileScreen
        console.log('🎯 Using XPService to get user XP...');
        const xpService = XPService.getInstance();
        let xpData = await xpService.getUserXP(userId);
        
        console.log('📊 XPService result:', xpData);

        let userLevel = 1;
        let userXP = 0;

        if (xpData) {
          userLevel = xpData.current_level || 1;
          userXP = xpData.total_xp || 0;
          console.log('✅ Found XP data via XPService:', { userLevel, userXP });
        } else {
          console.log('❌ No XP data found via XPService');
        }

        // Подсчитываем репорты
        console.log('📈 Counting reports...');
        const { count: reportsCount, error: reportsError } = await supabase
          .from('incidents')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        console.log('📈 Reports result:', { reportsCount, reportsError });

        // Подсчитываем сообщения
        console.log('💬 Counting messages...');
        const { count: messagesCount, error: messagesError } = await supabase
          .from('community_messages')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId);

        console.log('💬 Messages result:', { messagesCount, messagesError });

        const finalStats = {
          level: userLevel,
          total_xp: userXP,
          total_reports: reportsCount || 0,
          total_messages: messagesCount || 0
        };

        console.log('🎯 Setting final stats:', finalStats);
        setStats(finalStats);

      } catch (err) {
        console.error('💥 Error in fetchUserStats:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        console.log('✅ fetchUserStats completed');
        setLoading(false);
      }
    };

    fetchUserStats();
  }, [userId]);

  console.log('🔄 useUserStats returning:', { ...stats, loading, error });
  return { ...stats, loading, error };
};
