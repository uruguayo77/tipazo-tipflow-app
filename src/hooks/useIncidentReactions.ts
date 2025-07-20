import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { incidentEventEmitter } from '@/utils/incidentEvents';
import { getGlobalUpdateReactionFunction } from './useIncidentsRealtime';

export const useIncidentReactionsMutations = (updateReactionFn?: (incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => void) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const confirmIncident = useMutation({
    mutationFn: async ({ incidentId, currentReaction }: { incidentId: string; currentReaction?: 'confirm' | 'reject' | null }) => {
      if (!user) throw new Error('Usuario no autenticado');

      const { data: existingConfirmation } = await supabase
        .from('incident_confirmations')
        .select('id')
        .eq('incident_id', incidentId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingConfirmation) {
        const { error } = await supabase
          .from('incident_confirmations')
          .delete()
          .eq('incident_id', incidentId)
          .eq('user_id', user.id);

        if (error) throw error;
        return { action: 'removed' };
      } else {
        const { data: existingRejection } = await supabase
          .from('incident_rejections')
          .select('id')
          .eq('incident_id', incidentId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingRejection) {
          await supabase
            .from('incident_rejections')
            .delete()
            .eq('incident_id', incidentId)
            .eq('user_id', user.id);
        }

        const { error } = await supabase
          .from('incident_confirmations')
          .insert({
            incident_id: incidentId,
            user_id: user.id
          });

        if (error) throw error;
        return { action: 'added', overrode_rejection: !!existingRejection };
      }
    },
    onMutate: async ({ incidentId, currentReaction }) => {
      console.log('🚀 Optimistic confirm reaction for incident:', incidentId, 'current:', currentReaction);
      
      const wasConfirmed = currentReaction === 'confirm';
      const wasRejected = currentReaction === 'reject';
      
      if (updateReactionFn) {
        console.log('🔥 Using DIRECT update function');
        if (wasConfirmed) {
          updateReactionFn(incidentId, null, { confirm: -1 });
        } else {
          updateReactionFn(incidentId, 'confirm', { 
            confirm: 1, 
            reject: wasRejected ? -1 : 0 
          });
        }
      } else {
        console.log('❌ No update function provided');
      }
      
      if (wasConfirmed) {
        console.log('📤 Emitting: remove confirmation');
        incidentEventEmitter.emit({
          incidentId,
          reactionType: null,
          countChange: { confirm: -1 }
        });
      } else {
        console.log('📤 Emitting: add confirmation');
        incidentEventEmitter.emit({
          incidentId,
          reactionType: 'confirm',
          countChange: { 
            confirm: 1, 
            reject: wasRejected ? -1 : 0 
          }
        });
      }
      
      return { incidentId };
    },
    onSuccess: () => {
      console.log('✅ Confirm reaction successful');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['incidents-realtime'] });
      }, 500);
    },
    onError: (error, variables) => {
      console.error('❌ Error confirming incident:', error);
      
      queryClient.invalidateQueries({ queryKey: ['incidents-realtime'] });
      
      toast({
        title: t('error'),
        description: t('errorSavingReaction'),
        variant: 'destructive',
      });
    }
  });

  const rejectIncident = useMutation({
    mutationFn: async ({ incidentId, currentReaction }: { incidentId: string; currentReaction?: 'confirm' | 'reject' | null }) => {
      if (!user) throw new Error('Usuario no autenticado');

      const { data: existingRejection } = await supabase
        .from('incident_rejections')
        .select('id')
        .eq('incident_id', incidentId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingRejection) {
        const { error } = await supabase
          .from('incident_rejections')
          .delete()
          .eq('incident_id', incidentId)
          .eq('user_id', user.id);

        if (error) throw error;
        return { action: 'removed' };
      } else {
        const { data: existingConfirmation } = await supabase
          .from('incident_confirmations')
          .select('id')
          .eq('incident_id', incidentId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingConfirmation) {
          await supabase
            .from('incident_confirmations')
            .delete()
            .eq('incident_id', incidentId)
            .eq('user_id', user.id);
        }

        const { error } = await supabase
          .from('incident_rejections')
          .insert({
            incident_id: incidentId,
            user_id: user.id
          });

        if (error) throw error;
        return { action: 'added', overrode_confirmation: !!existingConfirmation };
      }
    },
    onMutate: async ({ incidentId, currentReaction }) => {
      console.log('🚀 Optimistic reject reaction for incident:', incidentId, 'current:', currentReaction);
      
      const wasRejected = currentReaction === 'reject';
      const wasConfirmed = currentReaction === 'confirm';
      
      if (updateReactionFn) {
        console.log('🔥 Using DIRECT update function');
        if (wasRejected) {
          updateReactionFn(incidentId, null, { reject: -1 });
        } else {
          updateReactionFn(incidentId, 'reject', { 
            reject: 1, 
            confirm: wasConfirmed ? -1 : 0 
          });
        }
      } else {
        console.log('❌ No update function provided');
      }
      
      if (wasRejected) {
        console.log('📤 Emitting: remove rejection');
        incidentEventEmitter.emit({
          incidentId,
          reactionType: null,
          countChange: { reject: -1 }
        });
      } else {
        console.log('📤 Emitting: add rejection');
        incidentEventEmitter.emit({
          incidentId,
          reactionType: 'reject',
          countChange: { 
            reject: 1, 
            confirm: wasConfirmed ? -1 : 0 
          }
        });
      }
      
      return { incidentId };
    },
    onSuccess: () => {
      console.log('✅ Reject reaction successful');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['incidents-realtime'] });
      }, 500);
    },
    onError: (error, variables) => {
      console.error('❌ Error rejecting incident:', error);
      
      queryClient.invalidateQueries({ queryKey: ['incidents-realtime'] });
      
      toast({
        title: t('error'),
        description: t('errorSavingReaction'),
        variant: 'destructive',
      });
    }
  });

  return {
    confirmIncident,
    rejectIncident,
    isConfirmingIncident: confirmIncident.isPending,
    isRejectingIncident: rejectIncident.isPending
  };
};

export const useIncidentReactions = (updateReactionFn?: (incidentId: string, reactionType: 'confirm' | 'reject' | null, countChange: { confirm?: number; reject?: number }) => void) => {
  return useIncidentReactionsMutations(updateReactionFn);
}; 