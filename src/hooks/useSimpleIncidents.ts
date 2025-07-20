import { useState, useEffect, useRef } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { realtimeService } from '@/services/realtimeService';

type Incident = Tables<'incidents'>;

export const useSimpleIncidents = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const loadIncidents = useCallback(async () => {
    console.log('[useSimpleIncidents] Fetching incidents...');
    setLoading(true);
    try {
      // Самый простой запрос для получения всех инцидентов
      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[useSimpleIncidents] Error loading incidents:', error);
        setIncidents([]);
        return;
      }

      console.log(`[useSimpleIncidents] Successfully loaded ${data.length} incidents.`);
      setIncidents(data || []);
    } catch (e) {
      console.error('[useSimpleIncidents] Caught exception:', e);
      setIncidents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    loadIncidents();

    if (!channelRef.current) {
      const channelName = 'simple-incidents';
      channelRef.current = realtimeService
        .getChannel(channelName)
        .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'incidents',
        },
        (payload) => {
          console.log('[useSimpleIncidents] Realtime change detected:', payload);
          loadIncidents();
        }
      );
    }

    return () => {
      realtimeService.dropChannel('simple-incidents');
      channelRef.current = null;
    };
  }, [loadIncidents]);

  return { incidents, loading };
}; 