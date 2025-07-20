import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';
import { incidentEventEmitter } from '@/utils/incidentEvents';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { realtimeService } from '@/services/realtimeService';

type Incident = Database['public']['Tables']['incidents']['Row'] & {
  user?: any;
  comments_count: number;
  confirm_count: number;
  reject_count: number;
  user_reaction?: 'confirm' | 'reject' | null;
};

// Глобальная функция для прямого обновления реакций
let globalUpdateReactionFunction: ((incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => void) | null = null;

export const setGlobalUpdateReactionFunction = (updateFn: typeof globalUpdateReactionFunction) => {
  globalUpdateReactionFunction = updateFn;
};

export const getGlobalUpdateReactionFunction = () => globalUpdateReactionFunction;

export const useIncidentsRealtime = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const channelRef = useRef<RealtimeChannel | null>(null);

  // Прямая загрузка данных из БД без кэширования
  const loadIncidents = useCallback(async () => {
    console.log('--- useIncidentsRealtime: loadIncidents START ---');
    try {
      // Получаем инциденты с базовой информацией
      const { data, error } = await supabase
        .from('incidents')
        .select(`
          *,
          user:profiles(full_name, avatar_url, email)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('--- useIncidentsRealtime: ERROR ---', error);
        return;
      }
      
      console.log('--- useIncidentsRealtime: DATA FROM SUPABASE ---', data);

      if (!data || data.length === 0) {
        setIncidents([]);
        return;
      }

      // Получаем дополнительные данные для каждого инцидента
      const incidentIds = data.map(incident => incident.id);

      // Получаем количество комментариев
      const { data: commentsData } = await supabase
        .from('incident_comments')
        .select('incident_id')
        .in('incident_id', incidentIds);

      // Получаем счетчики подтверждений
      const { data: confirmationsData } = await supabase
        .from('incident_confirmations')
        .select('incident_id')
        .in('incident_id', incidentIds);

      // Получаем счетчики отклонений
      const { data: rejectionsData } = await supabase
        .from('incident_rejections')
        .select('incident_id')
        .in('incident_id', incidentIds);

      // Получаем реакции текущего пользователя если он авторизован
      let userReactions: Record<string, 'confirm' | 'reject'> = {};
      if (user) {
        const { data: userConfirmations } = await supabase
          .from('incident_confirmations')
          .select('incident_id')
          .eq('user_id', user.id)
          .in('incident_id', incidentIds);

        const { data: userRejections } = await supabase
          .from('incident_rejections')
          .select('incident_id')
          .eq('user_id', user.id)
          .in('incident_id', incidentIds);

        (userConfirmations || []).forEach(conf => {
          userReactions[conf.incident_id] = 'confirm';
        });
        (userRejections || []).forEach(rej => {
          userReactions[rej.incident_id] = 'reject';
        });
      }

      // Подсчитываем комментарии
      const commentCounts = (commentsData || []).reduce((acc, comment) => {
        acc[comment.incident_id] = (acc[comment.incident_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Подсчитываем подтверждения
      const confirmCounts = (confirmationsData || []).reduce((acc, conf) => {
        acc[conf.incident_id] = (acc[conf.incident_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Подсчитываем отклонения
      const rejectCounts = (rejectionsData || []).reduce((acc, rej) => {
        acc[rej.incident_id] = (acc[rej.incident_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Преобразуем данные
      const processedIncidents: Incident[] = data.map((incident: any) => ({
        ...incident,
        comments_count: commentCounts[incident.id] || 0,
        confirm_count: confirmCounts[incident.id] || 0,
        reject_count: rejectCounts[incident.id] || 0,
        user_reaction: userReactions[incident.id] || null,
      }));

      setIncidents(processedIncidents);
      console.log('--- useIncidentsRealtime: PROCESSED ---', processedIncidents.length);
      console.log('📊 Sample incident with counts:', processedIncidents[0]);
    } catch (error) {
      console.error('--- useIncidentsRealtime: CATCH ERROR ---', error);
    } finally {
      setLoading(false);
      console.log('--- useIncidentsRealtime: loadIncidents FINISH ---');
    }
  }, [user]);

  // Мгновенное создание инцидента
  const createIncident = useCallback(async (incidentData: any) => {
    if (!user) {
      toast.error('Необходима авторизация');
      return { success: false };
    }

    try {
      const { data, error } = await supabase
        .from('incidents')
        .insert([{
          ...incidentData,
          user_id: user.id,
        }])
        .select(`
          *,
          user:profiles(full_name, avatar_url, email, role)
        `)
        .single();

      if (error) {
        console.error('Error creating incident:', error);
        toast.error('Ошибка при создании инцидента');
        return { success: false };
      }

      // Мгновенное обновление состояния
      const newIncident = {
        ...data,
        comments_count: 0,
        confirm_count: 0,
        reject_count: 0,
      };

      setIncidents(prev => [newIncident as Incident, ...prev]);
      toast.success('Инцидент успешно создан');
      return { success: true, data: newIncident };
    } catch (error) {
      console.error('Error in createIncident:', error);
      toast.error('Ошибка при создании инцидента');
      return { success: false };
    }
  }, [user]);

  // Мгновенное удаление инцидента
  const deleteIncident = useCallback(async (incidentId: string) => {
    try {
      const { error } = await supabase.rpc('archive_and_delete_incident', {
        incident_id: incidentId,
      });

      if (error) {
        console.error('Error archiving incident:', error);
        toast.error('Ошибка при архивации инцидента');
        return { success: false };
      }

      // Мгновенное удаление из состояния
      setIncidents(prev => prev.filter(incident => incident.id !== incidentId));
      toast.success('Инцидент успешно архивирован');
      return { success: true };
    } catch (error) {
      console.error('Error in deleteIncident:', error);
      toast.error('Ошибка при архивации инцидента');
      return { success: false };
    }
  }, []);

  // Обновление инцидента
  const updateIncident = useCallback(async (incidentId: string, updates: any) => {
    try {
      const { data, error } = await supabase
        .from('incidents')
        .update(updates)
        .eq('id', incidentId)
        .select(`
          *,
          user:profiles(full_name, avatar_url, email, role)
        `)
        .single();

      if (error) {
        console.error('Error updating incident:', error);
        toast.error('Ошибка при обновлении инцидента');
        return { success: false };
      }

      // Мгновенное обновление состояния
      const updatedIncident = {
        ...data,
        comments_count: 0,
        confirm_count: 0,
        reject_count: 0,
      };

      setIncidents(prev => prev.map(incident => 
        incident.id === incidentId ? { ...incident, ...updatedIncident } : incident
      ));

      toast.success('Инцидент успешно обновлен');
      return { success: true, data: updatedIncident };
    } catch (error) {
      console.error('Error in updateIncident:', error);
      toast.error('Ошибка при обновлении инцидента');
      return { success: false };
    }
  }, []);

  // Мгновенное обновление реакций (для оптимистичного UI)
  const updateIncidentReaction = useCallback((incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => {
    console.log('🚀 Updating incident reaction locally:', { incidentId, reactionType, countChange });
    
    setIncidents(prev => prev.map(incident => {
      if (incident.id === incidentId) {
        return {
          ...incident,
          user_reaction: reactionType,
          confirm_count: (incident.confirm_count || 0) + (countChange.confirm || 0),
          reject_count: (incident.reject_count || 0) + (countChange.reject || 0),
        };
      }
      return incident;
    }));
  }, []);

  useEffect(() => {
    if (user) {
      loadIncidents();
    } else {
      setLoading(false);
    }
  }, [user, loadIncidents]);

  useEffect(() => {
    // Подписка на изменения в реальном времени
    if (!channelRef.current) {
      const channel = realtimeService.getChannel('incidents-simple-realtime');
      
      // Если канал не создался (возможно, уже создается), пропускаем
      if (!channel) {
        console.log('[useIncidentsRealtime] Channel not ready, skipping setup');
        return;
      }
      
      channelRef.current = channel.on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incidents' },
          (payload) => {
            console.log('Realtime change received on incidents table:', payload);
            // Просто перезагружаем все инциденты для простоты
            loadIncidents();
          }
        );
    }

    // cleanup
    return () => {
      realtimeService.dropChannel('incidents-simple-realtime');
      channelRef.current = null;
    };
  }, [user, loadIncidents]);
  
  // Экспортируем все необходимые функции
  return { 
    incidents, 
    loading, 
    createIncident, 
    deleteIncident, 
    updateIncident, 
    updateIncidentReaction, 
    refetch: loadIncidents 
  };
}; 