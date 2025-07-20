import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';
import { useEffect, useRef } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { realtimeService } from '@/services/realtimeService';

type Incident = Tables<'incidents'> & {
  confirm_count?: number;
  reject_count?: number;
  user_reaction?: 'confirm' | 'reject' | null;
  comments?: {
    id: string;
    content: string;
    user: {
      full_name: string | null;
      avatar_url: string | null;
    } | null;
  }[];
};

export const useIncidentsOld = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const incidents = useQuery({
    queryKey: ['incidents'],
    queryFn: async () => {
      if (!user) return [];
      
      console.log('🔄 useIncidents: Loading incidents from database...');
      console.time('incidents-load');
      
      // Загружаем базовые данные инцидентов
      const { data: incidentsData, error: incidentsError } = await supabase
        .from('incidents')
        .select(`
          *,
          comments:incident_comments(
            id,
            content,
            user_id,
            created_at,
            is_anonymous,
            user:profiles(
              full_name,
              avatar_url
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (incidentsError) throw incidentsError;

      if (!incidentsData || incidentsData.length === 0) {
        console.timeEnd('incidents-load');
        return [];
      }

      // Параллельная загрузка реакций (оптимизировано)
      const incidentIds = incidentsData.map(i => i.id);
      
      const [confirmations, rejections, userConfirmations, userRejections] = await Promise.all([
        supabase.from('incident_confirmations').select('incident_id').in('incident_id', incidentIds),
        supabase.from('incident_rejections').select('incident_id').in('incident_id', incidentIds),
        supabase.from('incident_confirmations').select('incident_id').in('incident_id', incidentIds).eq('user_id', user.id),
        supabase.from('incident_rejections').select('incident_id').in('incident_id', incidentIds).eq('user_id', user.id)
      ]);

      // Группируем результаты для быстрого доступа
      const confirmCounts = confirmations.data?.reduce((acc, c) => {
        acc[c.incident_id] = (acc[c.incident_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const rejectCounts = rejections.data?.reduce((acc, r) => {
        acc[r.incident_id] = (acc[r.incident_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const userConfirmsSet = new Set(userConfirmations.data?.map(c => c.incident_id));
      const userRejectsSet = new Set(userRejections.data?.map(r => r.incident_id));

      // Обогащаем данные
      const enrichedIncidents = incidentsData.map(incident => ({
        ...incident,
        confirm_count: confirmCounts[incident.id] || 0,
        reject_count: rejectCounts[incident.id] || 0,
        user_reaction: userConfirmsSet.has(incident.id) ? 'confirm' as const 
                     : userRejectsSet.has(incident.id) ? 'reject' as const 
                     : null,
      }));

      console.timeEnd('incidents-load');
      console.log('✅ useIncidents: Loaded', enrichedIncidents.length, 'incidents');
      
      return enrichedIncidents as Incident[];
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // 5 минут - данные считаются свежими
    refetchOnWindowFocus: false, // Не перезагружать при фокусе
  });

  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!user) return;

    console.log('🚀 useIncidents: Setting up Real-time subscriptions...');
    console.time('incidents-realtime-setup');

    if (!channelRef.current) {
      const channelName = 'incidents-realtime';
      channelRef.current = realtimeService
        .getChannel(channelName)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'incidents' },
          async (payload) => {
            console.log('🔥 NEW incident detected:', payload.new);
            console.time('incident-insert-process');
            
            // МГНОВЕННОЕ добавление нового инцидента в кэш
            queryClient.setQueryData(['incidents'], (oldData: Incident[] = []) => {
              const newIncident = payload.new as Tables<'incidents'>;
              
              // Добавляем базовые счетчики для нового инцидента
              const enrichedIncident: Incident = {
                ...newIncident,
                confirm_count: 0,
                reject_count: 0,
                user_reaction: null,
                comments: []
              };
              
              console.timeEnd('incident-insert-process');
              console.log('✅ Added new incident to cache:', enrichedIncident.id);
              
              return [enrichedIncident, ...oldData];
            });
          }
        )
        .on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'incidents' },
          (payload) => {
            console.log('🗑️ DELETED incident:', payload.old);
            console.time('incident-delete-process');
            
            // МГНОВЕННОЕ удаление из кэша
            queryClient.setQueryData(['incidents'], (oldData: Incident[] = []) => {
              const filtered = oldData.filter(incident => incident.id !== payload.old.id);
              console.timeEnd('incident-delete-process');
              console.log('✅ Removed incident from cache:', payload.old.id);
              return filtered;
            });
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'incidents' },
          (payload) => {
            console.log('✏️ UPDATED incident:', payload.new);
            console.time('incident-update-process');
            
            // МГНОВЕННОЕ обновление в кэше
            queryClient.setQueryData(['incidents'], (oldData: Incident[] = []) => {
              const updated = oldData.map(incident => 
                incident.id === payload.new.id 
                  ? { ...incident, ...payload.new }
                  : incident
              );
              console.timeEnd('incident-update-process');
              console.log('✅ Updated incident in cache:', payload.new.id);
              return updated;
            });
          }
        )
        // Реакции и комментарии - менее критичны, используем invalidation
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incident_confirmations' },
          () => {
            console.log('🔄 Incident confirmations changed - refreshing...');
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incident_rejections' },
          () => {
            console.log('🔄 Incident rejections changed - refreshing...');
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incident_comments' },
          () => {
            console.log('🔄 Incident comments changed - refreshing...');
            queryClient.invalidateQueries({ queryKey: ['incidents'] });
          }
        );
    }

    return () => {
      realtimeService.dropChannel('incidents-realtime');
      channelRef.current = null;
    };
  }, [user, queryClient]);

  const createIncident = useMutation({
    mutationFn: async (incidentData: Omit<Tables<'incidents'>, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
      const { data, error } = await supabase
        .from('incidents')
        .insert({ ...incidentData, user_id: user?.id })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    // OPTIMISTIC UPDATE - показываем сразу, не дожидаясь ответа сервера
    onMutate: async (newIncident) => {
      console.log('🚀 Creating incident optimistically...');
      await queryClient.cancelQueries({ queryKey: ['incidents'] });
      
      const optimisticIncident: Incident = {
        id: `temp-${Date.now()}`, // Временный ID
        ...newIncident,
        user_id: user?.id || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        confirm_count: 0,
        reject_count: 0,
        user_reaction: null,
        comments: []
      };

      queryClient.setQueryData(['incidents'], (old: Incident[] = []) => {
        console.log('✅ Added optimistic incident:', optimisticIncident.id);
        return [optimisticIncident, ...old];
      });

      return { optimisticIncident };
    },
    onSuccess: (realIncident, variables, context) => {
      console.log('✅ Incident created successfully, replacing optimistic...');
      // Заменяем временный инцидент на реальный
      queryClient.setQueryData(['incidents'], (old: Incident[] = []) => 
        old.map(incident => 
          incident.id === context?.optimisticIncident.id 
            ? { 
                ...realIncident, 
                confirm_count: 0, 
                reject_count: 0, 
                user_reaction: null, 
                comments: [] 
              }
            : incident
        )
      );
    },
    onError: (error, variables, context) => {
      console.error('❌ Failed to create incident, removing optimistic:', error);
      // Убираем optimistic update при ошибке
      queryClient.setQueryData(['incidents'], (old: Incident[] = []) => 
        old.filter(incident => incident.id !== context?.optimisticIncident.id)
      );
    }
  });

  const updateIncident = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Incident> & { id: string }) => {
      const { data, error } = await supabase
        .from('incidents')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
    },
  });

  const deleteIncident = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('incidents')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    // OPTIMISTIC DELETE - удаляем сразу из UI
    onMutate: async (deletingId) => {
      console.log('🗑️ Deleting incident optimistically:', deletingId);
      await queryClient.cancelQueries({ queryKey: ['incidents'] });
      
      const previousIncidents = queryClient.getQueryData(['incidents']);
      
      queryClient.setQueryData(['incidents'], (old: Incident[] = []) => {
        const filtered = old.filter(incident => incident.id !== deletingId);
        console.log('✅ Removed incident optimistically:', deletingId);
        return filtered;
      });

      return { previousIncidents, deletingId };
    },
    onError: (error, deletingId, context) => {
      console.error('❌ Failed to delete incident, restoring:', error);
      // Восстанавливаем при ошибке
      if (context?.previousIncidents) {
        queryClient.setQueryData(['incidents'], context.previousIncidents);
      }
    },
    onSuccess: (data, deletingId) => {
      console.log('✅ Incident deleted successfully:', deletingId);
      // Дополнительной обработки не нужно - optimistic update уже сработал
    }
  });

  return {
    incidents: incidents.data || [],
    isLoading: incidents.isLoading,
    error: incidents.error,
    createIncident,
    updateIncident,
    deleteIncident,
  };
};
