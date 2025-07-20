import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type HistoricalIncident = Database['public']['Tables']['historical_incidents']['Row'];

export const useHistoricalIncidents = () => {
  const [historicalIncidents, setHistoricalIncidents] = useState<HistoricalIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  const fetchHistoricalIncidents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('historical_incidents')
        .select('*');

      if (fetchError) {
        throw fetchError;
      }

      setHistoricalIncidents(data || []);
    } catch (e) {
      console.error('Error fetching historical incidents:', e);
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistoricalIncidents();
  }, [fetchHistoricalIncidents]);

  return { historicalIncidents, loading, error, refetch: fetchHistoricalIncidents };
}; 