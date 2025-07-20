import { useState, useEffect, useRef } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { CommunityThread, ThreadMessage, Profile } from '@/integrations/supabase/types';
import { realtimeService } from '@/services/realtimeService';

export interface CommunityMessage {
  id: string;
  thread_id: string;
  user_id: string;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  reply_to_id?: string;
  user?: {
    full_name?: string;
    email: string;
  };
  reply_to?: {
    id: string;
    content: string;
    user_id: string;
    is_anonymous: boolean;
    user?: {
      full_name?: string;
      email: string;
    };
  };
}

export interface CommunityReport {
  id: string;
  user_id: string;
  description: string;
  photo_url?: string;
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  is_anonymous: boolean;
  confirmations: number;
  rejections: number;
  comments_count: number;
  created_at: string;
  user?: {
    full_name?: string;
    email: string;
  };
  user_confirmed?: boolean;
  user_rejected?: boolean;
}

export const useUserRole = () => {
  const { user } = useAuth();

  const { data: userRole } = useQuery({
    queryKey: ['user-role'],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error) return null;
      return data?.role;
    },
    enabled: !!user,
  });

  return {
    userRole,
    isAdmin: userRole === 'admin',
    isMasterAdmin: userRole === 'master_admin'
  };
};

export const useCommunityThreads = () => {
  const { data: threads = [], isLoading } = useQuery<CommunityThread[]>({
    queryKey: ['community-threads'],
    queryFn: async () => {
      // Получаем треды
      const { data: threadsData, error: threadsError } = await supabase
        .from('community_threads')
        .select('*')
        .order('created_at', { ascending: true });

      if (threadsError) throw threadsError;
      
      if (!threadsData || threadsData.length === 0) {
        return [];
      }

      // Получаем информацию о пользователях
      const userIds = [...new Set(threadsData.map(thread => thread.creator_id))];
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      if (usersError) {
        console.error('Error fetching users:', usersError);
      }

      // Получаем роли пользователей
      const { data: userRolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      if (rolesError) {
        console.error('Error fetching user roles:', rolesError);
      }

      // Получаем количество сообщений для каждого треда
      const threadsWithDetails = await Promise.all(
        threadsData.map(async (thread) => {
          const { count, error: countError } = await supabase
            .from('thread_messages')
            .select('*', { count: 'exact', head: true })
            .eq('thread_id', thread.id);

          if (countError) {
            console.error('Error counting messages for thread:', thread.id, countError);
          }

          const user = usersData?.find(user => user.id === thread.creator_id);
          const userRole = userRolesData?.find(role => role.user_id === thread.creator_id);
          const isUserAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
          
          // Для админов и специального пользователя ALEKSEY LVOV скрываем имена
          const shouldHideName = isUserAdmin || 
                               user?.full_name === 'ALEKSEY LVOV' ||
                               user?.email === 'bb@bbbbb.cc';

          return {
            ...thread,
            user: shouldHideName ? { ...user, full_name: '' } : user,
            message_count: count || 0
          };
        })
      );
      
      return threadsWithDetails;
    }
  });

  return { threads, isLoading };
};

export const useThreadMessages = (threadId: string) => {
  const { data: messages = [], isLoading } = useQuery<ThreadMessage[]>({
    queryKey: ['thread-messages', threadId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('thread_messages')
        .select(`
          *,
          user:profiles(*),
          reply_to:thread_messages!reply_to_id (
            id,
            content,
            user_id,
            is_anonymous,
            user:profiles(*)
          )
        `)
        .eq('thread_id', threadId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!threadId
  });

  return { messages, isLoading };
};

export const useCommunityMessages = (threadId: string | null) => {
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['community-messages', threadId],
    queryFn: async () => {
      if (!threadId) return [];
      
      // First get messages
      const { data: messagesData, error: messagesError } = await supabase
        .from('community_messages')
        .select('*')
        .eq('thread_id', threadId)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      if (!messagesData || messagesData.length === 0) {
        return [];
      }

      // Get user profiles
      const userIds = [...new Set(messagesData.map(message => message.user_id))];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Get user roles
      const { data: userRolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      if (rolesError) {
        console.error('Error fetching user roles:', rolesError);
      }

      // Combine messages with user data
      const messagesWithUsers = messagesData.map(message => {
        const user = (profilesData || []).find(profile => profile.id === message.user_id) || {
          full_name: 'Usuario desconocido',
          email: 'unknown@example.com'
        };

        const userRole = (userRolesData || []).find(role => role.user_id === message.user_id);
        const isUserAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
        
        // For admins and specific user (ALEKSEY LVOV), don't show name - only role will be shown via UserRoleBadgeWrapper
        const shouldHideName = isUserAdmin || 
                             user.full_name === 'ALEKSEY LVOV' ||
                             user.email === 'bb@bbbbb.cc';

        return {
          ...message,
          user: shouldHideName ? { full_name: '', email: user.email } : user
        };
      });

      return messagesWithUsers as CommunityMessage[];
    },
    enabled: !!threadId,
  });

  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!threadId) return;

    if (!channelRef.current) {
      const channelName = `community-messages-${threadId}`;
      channelRef.current = realtimeService
        .getChannel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'community_messages',
          filter: `thread_id=eq.${threadId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['community-messages', threadId] });
          queryClient.invalidateQueries({ queryKey: ['community-threads'] });
        }
      )
      .subscribe();
    }

    return () => {
      realtimeService.dropChannel(`community-messages-${threadId}`);
      channelRef.current = null;
    };
  }, [threadId, queryClient]);

  return { messages, isLoading };
};

export const useCommunityReports = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['community-reports'],
    queryFn: async () => {
      // First get reports
      const { data: reportsData, error: reportsError } = await supabase
        .from('community_reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (reportsError) throw reportsError;

      if (!reportsData || reportsData.length === 0) {
        return [];
      }

      // Get user profiles
      const userIds = [...new Set(reportsData.map(report => report.user_id))];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Get user roles to hide admin/master_admin names
      const { data: userRolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      if (rolesError) {
        console.error('Error fetching user roles:', rolesError);
      }

      if (user) {
        const reportsWithUserActions = await Promise.all(
          reportsData.map(async (report) => {
            const { data: confirmation } = await supabase
              .from('report_confirmations')
              .select('id')
              .eq('report_id', report.id)
              .eq('user_id', user.id)
              .maybeSingle();

            // Check for user rejection
            const { data: rejection } = await supabase
              .from('report_rejections')
              .select('id')
              .eq('report_id', report.id)
              .eq('user_id', user.id)
              .maybeSingle();

            const userProfile = profilesData?.find(profile => profile.id === report.user_id) || {
              full_name: 'Usuario desconocido',
              email: 'unknown@example.com'
            };

            const userRole = userRolesData?.find(role => role.user_id === report.user_id);
            const isUserAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
            
            // For admins and specific user (ALEKSEY LVOV), don't show name - only role will be shown via UserRoleBadgeWrapper
            const shouldHideName = isUserAdmin || 
                                 userProfile.full_name === 'ALEKSEY LVOV' ||
                                 userProfile.email === 'bb@bbbbb.cc';

            return {
              ...report,
              user: shouldHideName ? { full_name: '', email: userProfile.email } : userProfile,
              user_confirmed: !!confirmation,
              user_rejected: !!rejection,
              rejections: report.rejections || 0,
              comments_count: report.comments_count || 0
            };
          })
        );
        return reportsWithUserActions as CommunityReport[];
      }

      const reportsWithUsers = reportsData.map(report => {
        const userProfile = profilesData?.find(profile => profile.id === report.user_id) || {
          full_name: 'Usuario desconocido',
          email: 'unknown@example.com'
        };

        const userRole = userRolesData?.find(role => role.user_id === report.user_id);
        const isUserAdmin = userRole?.role === 'admin' || userRole?.role === 'master_admin';
        
        // For admins and specific user (ALEKSEY LVOV), don't show name - only role will be shown via UserRoleBadgeWrapper
        const shouldHideName = isUserAdmin || 
                             userProfile.full_name === 'ALEKSEY LVOV' ||
                             userProfile.email === 'bb@bbbbb.cc';

        return {
          ...report,
          user: shouldHideName ? { full_name: '', email: userProfile.email } : userProfile,
          comments_count: report.comments_count || 0
        };
      });

      return reportsWithUsers as CommunityReport[];
    },
  });

  const reportsChannelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!reportsChannelRef.current) {
      const channelName = `community-reports`;
      const channel = realtimeService.getChannel(channelName);
      
      // Add listeners separately
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'community_reports'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['community-reports'] });
        }
      );
      
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'report_confirmations'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['community-reports'] });
        }
      );
      
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'report_rejections'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['community-reports'] });
        }
      );
      
      channel.subscribe();
      reportsChannelRef.current = channel;
    }

    return () => {
      realtimeService.dropChannel('community-reports');
      reportsChannelRef.current = null;
    };
  }, [queryClient]);

  return { reports, isLoading };
};

export const useCommunityMutations = () => {
  const { user } = useAuth();
  const { isMasterAdmin, isAdmin } = useUserRole();
  const queryClient = useQueryClient();

  const createThread = useMutation({
    mutationFn: async ({ title, description }: { title: string; description?: string }) => {
      console.log('Creating thread with data:', { title, description, userId: user?.id });
      
      if (!user) throw new Error('Usuario no autenticado');

      if (!isMasterAdmin) {
        console.log('Checking existing threads for user...');
        const { data: existingThreads } = await supabase
          .from('community_threads')
          .select('id')
          .eq('creator_id', user.id)
          .eq('is_main', false);

        console.log('Existing threads count:', existingThreads?.length || 0);

        if (existingThreads && existingThreads.length > 0) {
          throw new Error('El usuario ya tiene una discusión');
        }
      }

      console.log('Inserting new thread...');
      const { data, error } = await supabase
        .from('community_threads')
        .insert({
          title,
          description,
          creator_id: user.id,
          is_main: false
        })
        .select('*')
        .single();

      if (error) {
        console.error('Insert error:', error);
        throw error;
      }
      
      console.log('Thread created successfully:', data);
      return data;
    },
    onSuccess: (data) => {
      console.log('Thread creation onSuccess triggered, invalidating queries...');
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
      queryClient.refetchQueries({ queryKey: ['community-threads'] });
    },
    onError: (error) => {
      console.error('Thread creation onError triggered:', error);
    }
  });

  const deleteThread = useMutation({
    mutationFn: async (threadId: string) => {
      console.log('Starting deleteThread mutation for:', threadId);
      
      if (!user || !isMasterAdmin) {
        console.error('Unauthorized delete attempt - user:', user?.id, 'isMasterAdmin:', isMasterAdmin);
        throw new Error('No autorizado: Solo los master admin pueden eliminar discusiones');
      }

      console.log('User authorized, proceeding with deletion...');

      // Сначала удаляем все сообщения в ветке
      console.log('Deleting messages for thread:', threadId);
      const { error: messagesError } = await supabase
        .from('community_messages')
        .delete()
        .eq('thread_id', threadId);

      if (messagesError) {
        console.error('Error deleting messages:', messagesError);
        throw new Error(`Error al eliminar los mensajes: ${messagesError.message}`);
      }

      // Затем удаляем ветку и проверяем результат
      console.log('Deleting thread:', threadId);
      const { data: deletedThreads, error: threadError, count } = await supabase
        .from('community_threads')
        .delete()
        .eq('id', threadId)
        .select('*');

      if (threadError) {
        console.error('Error deleting thread:', threadError);
        throw new Error(`Error al eliminar la discusión: ${threadError.message}`);
      }

      // Проверяем было ли что-то удалено
      if (!deletedThreads || deletedThreads.length === 0) {
        console.log('No threads were deleted - thread may have already been removed');
        throw new Error('La discusión ya fue eliminada o no se encontró');
      }

      const deletedThread = deletedThreads[0];
      console.log('Thread deleted successfully:', deletedThread);
      return deletedThread;
    },
    onSuccess: (deletedThread) => {
      console.log('Thread deletion successful:', deletedThread?.id);
      
      // Обновляем кеш немедленно
      queryClient.setQueryData(['community-threads'], (oldData: CommunityThread[] | undefined) => {
        if (!oldData) return [];
        return oldData.filter(thread => thread.id !== deletedThread?.id);
      });
      
      // Также инвалидируем для обеспечения консистентности
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
      queryClient.refetchQueries({ queryKey: ['community-threads'] });
      
      toast({
        title: 'Discusión eliminada',
        description: 'La discusión ha sido eliminada exitosamente',
      });
    },
    onError: (error) => {
      console.error('Thread deletion failed:', error);
      toast({
        title: 'Error',
        description: error.message || 'Error al eliminar la discusión',
        variant: 'destructive',
      });
    }
  });

  const updateThread = useMutation({
    mutationFn: async ({ threadId, title, description }: { threadId: string; title: string; description?: string }) => {
      if (!user || !isMasterAdmin) {
        throw new Error('No autorizado');
      }

      const { data, error } = await supabase
        .from('community_threads')
        .update({ title, description })
        .eq('id', threadId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
    },
  });

  const sendMessage = useMutation({
    mutationFn: async ({ 
      threadId, 
      content, 
      isAnonymous = false,
      replyToId = null 
    }: { 
      threadId: string; 
      content: string; 
      isAnonymous?: boolean;
      replyToId?: string | null;
    }) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('thread_messages')
        .insert([
          {
            thread_id: threadId,
            user_id: user.id,
            content,
            is_anonymous: isAnonymous,
            reply_to_id: replyToId
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['thread-messages', variables.threadId] });
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
    }
  });

  const deleteMessage = useMutation({
    mutationFn: async ({ threadId, messageId }: { threadId: string; messageId: string }) => {
      console.log('🔍 Delete message started:', { messageId, userId: user?.id, isMasterAdmin, isAdmin });
      
      if (!user) throw new Error('Usuario no autenticado');

      // First get the message to check permissions
      const { data: messageToDelete, error: fetchError } = await supabase
        .from('thread_messages')
        .select('*')
        .eq('id', messageId)
        .single();

      console.log('📋 Message to delete:', { messageToDelete, fetchError });

      if (fetchError) throw fetchError;
      if (!messageToDelete) throw new Error('Mensaje no encontrado');

      // Check if user can delete this message
      const canDelete = messageToDelete.user_id === user.id || isAdmin || isMasterAdmin;
      
      if (!canDelete) {
        throw new Error('No tienes permisos para eliminar este mensaje');
      }

      // Delete the message
      console.log('🗑️ Deleting message...');
      const { error: deleteError } = await supabase
        .from('thread_messages')
        .delete()
        .eq('id', messageId);

      console.log('🗑️ Delete result:', { deleteError });

      if (deleteError) {
        console.error('❌ Error deleting message:', deleteError);
        throw deleteError;
      }

      console.log('✅ Message deleted successfully');
      return messageToDelete;
    },
    onSuccess: (deletedMessage) => {
      // Update cache to remove the deleted message
      queryClient.setQueryData(['thread-messages', deletedMessage.thread_id], (oldData: ThreadMessage[] | undefined) => {
        if (!oldData) return [];
        return oldData.filter(message => message.id !== deletedMessage.id);
      });
      
      queryClient.invalidateQueries({ queryKey: ['thread-messages', deletedMessage.thread_id] });
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
      
      toast({
        title: 'Mensaje eliminado',
        description: 'El mensaje ha sido eliminado exitosamente',
      });
    },
    onError: (error) => {
      console.error('❌ Message deletion failed:', error);
      toast({
        title: 'Error',
        description: error.message || 'Error al eliminar el mensaje',
        variant: 'destructive',
      });
    }
  });

  const createReport = useMutation({
    mutationFn: async ({ description, photoUrl, isAnonymous, location }: {
      description: string;
      photoUrl?: string;
      isAnonymous: boolean;
      location?: { lat: number; lng: number; address: string };
    }) => {
      if (!user) throw new Error('Usuario no autenticado');

      const { data, error } = await supabase
        .from('community_reports')
        .insert({
          user_id: user.id,
          description,
          photo_url: photoUrl,
          location_lat: location?.lat,
          location_lng: location?.lng,
          location_address: location?.address,
          is_anonymous: isAnonymous
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-reports'] });
    },
  });

  const confirmReport = useMutation({
    mutationFn: async (reportId: string) => {
      if (!user) throw new Error('Usuario no autenticado');

      // Check if user already confirmed this report
      const { data: existingConfirmation } = await supabase
        .from('report_confirmations')
        .select('id')
        .eq('report_id', reportId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingConfirmation) {
        // Remove confirmation (toggle off)
        const { error } = await supabase
          .from('report_confirmations')
          .delete()
          .eq('report_id', reportId)
          .eq('user_id', user.id);

        if (error) throw error;

        // Счетчик обновится автоматически через триггер

        return { action: 'removed' };
      } else {
        // Check if user has rejected this report - if so, remove rejection first
        const { data: existingRejection } = await supabase
          .from('report_rejections')
          .select('id')
          .eq('report_id', reportId)
          .eq('user_id', user.id)
          .maybeSingle();

        let overrode_rejection = false;
        if (existingRejection) {
          // Remove existing rejection
          await supabase
            .from('report_rejections')
            .delete()
            .eq('report_id', reportId)
            .eq('user_id', user.id);

          // Счетчик rejections обновится автоматически через триггер
          overrode_rejection = true;
        }

        // Add confirmation (toggle on)
        const { error } = await supabase
        .from('report_confirmations')
        .insert({
          report_id: reportId,
          user_id: user.id
        });

      if (error) throw error;

        // Счетчик обновится автоматически через триггер

        return { action: 'added', overrode_rejection };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-reports'] });
    },
  });

  const rejectReport = useMutation({
    mutationFn: async (reportId: string) => {
      if (!user) throw new Error('Usuario no autenticado');

      // Check if user already rejected this report
      const { data: existingRejection } = await supabase
        .from('report_rejections')
        .select('id')
        .eq('report_id', reportId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingRejection) {
        // Remove rejection (toggle off)
        const { error } = await supabase
          .from('report_rejections')
          .delete()
          .eq('report_id', reportId)
          .eq('user_id', user.id);

        if (error) throw error;

        // Счетчик rejections обновится автоматически через триггер

        return { action: 'removed' };
      } else {
        // Check if user has confirmed this report - if so, remove confirmation first
        const { data: existingConfirmation } = await supabase
          .from('report_confirmations')
          .select('id')
          .eq('report_id', reportId)
          .eq('user_id', user.id)
          .maybeSingle();

        let overrode_confirmation = false;
        if (existingConfirmation) {
          // Remove existing confirmation
          await supabase
            .from('report_confirmations')
            .delete()
            .eq('report_id', reportId)
            .eq('user_id', user.id);

          // Счетчик confirmations обновится автоматически через триггер
          overrode_confirmation = true;
        }

        // Add rejection (toggle on)
        const { error } = await supabase
          .from('report_rejections')
          .insert({
            report_id: reportId,
            user_id: user.id
          });

        if (error) throw error;

        // Счетчик rejections обновится автоматически через триггер

        return { action: 'added', overrode_confirmation };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-reports'] });
    },
  });

  const deleteReport = useMutation({
    mutationFn: async (reportId: string) => {
      console.log('🔍 Delete report started:', { reportId, userId: user?.id, isMasterAdmin, isAdmin });
      
      if (!user || (!isMasterAdmin && !isAdmin)) {
        throw new Error('No autorizado: Solo los administradores pueden eliminar reportes');
      }

      // First get the report data before deletion
      const { data: reportToDelete, error: fetchError } = await supabase
        .from('community_reports')
        .select('*')
        .eq('id', reportId)
        .single();

      console.log('📋 Report to delete:', { reportToDelete, fetchError });

      if (fetchError) throw fetchError;
      if (!reportToDelete) throw new Error('Reporte no encontrado');

      // Delete all confirmations and rejections
      console.log('🗑️ Deleting confirmations...');
      const { error: confirmationsError } = await supabase
        .from('report_confirmations')
        .delete()
        .eq('report_id', reportId);

      if (confirmationsError) {
        console.error('❌ Error deleting confirmations:', confirmationsError);
        throw confirmationsError;
      }

      // Delete rejections
      console.log('🗑️ Deleting rejections...');
      const { error: rejectionsError } = await supabase
        .from('report_rejections')
        .delete()
        .eq('report_id', reportId);

      if (rejectionsError) {
        console.error('❌ Error deleting rejections:', rejectionsError);
        throw rejectionsError;
      }

      // Then delete the report
      console.log('🗑️ Deleting main report...');
      const { error: deleteError, count } = await supabase
        .from('community_reports')
        .delete()
        .eq('id', reportId);

      console.log('🗑️ Delete result:', { deleteError, count });

      if (deleteError) {
        console.error('❌ Error deleting report:', deleteError);
        throw deleteError;
      }

      console.log('✅ Report deleted successfully');
      return reportToDelete;
    },
    onSuccess: (deletedReport) => {
      queryClient.setQueryData(['community-reports'], (oldData: CommunityReport[] | undefined) => {
        if (!oldData) return [];
        return oldData.filter(report => report.id !== deletedReport?.id);
      });
      
      queryClient.invalidateQueries({ queryKey: ['community-reports'] });
      
      toast({
        title: 'Reporte eliminado',
        description: 'El reporte ha sido eliminado exitosamente',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al eliminar el reporte',
        variant: 'destructive',
      });
    }
  });

  const createMainThread = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Usuario no autenticado');

      const { data: existingMain } = await supabase
        .from('community_threads')
        .select('id')
        .eq('is_main', true)
        .single();

      if (existingMain) return existingMain;

      const { data, error } = await supabase
        .from('community_threads')
        .insert({
          title: 'Principal',
          description: 'Discusión principal para todos los usuarios de la comunidad',
          creator_id: user.id,
          is_main: true
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
    },
  });

  const setAsMainThread = useMutation({
    mutationFn: async (threadId: string) => {
      if (!user) throw new Error('Usuario no autenticado');
      if (!isMasterAdmin) throw new Error('Solo el master admin puede hacer esto');

      // Primero removemos is_main de todos los threads
      await supabase
        .from('community_threads')
        .update({ is_main: false })
        .eq('is_main', true);

      // Luego establecemos el thread actual como main
      const { error } = await supabase
        .from('community_threads')
        .update({ is_main: true })
        .eq('id', threadId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-threads'] });
      toast({
        title: 'Éxito',
        description: 'Thread establecido como principal',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Error al establecer como principal',
        variant: 'destructive',
      });
    }
  });

  return {
    createThread,
    deleteThread,
    updateThread,
    sendMessage,
    deleteMessage,
    createReport,
    confirmReport,
    rejectReport,
    deleteReport,
    createMainThread,
    setAsMainThread,
    isCreatingThread: createThread.isPending,
    isDeletingThread: deleteThread.isPending,
    isUpdatingThread: updateThread.isPending,
    isSendingMessage: sendMessage.isPending,
    isDeletingMessage: deleteMessage.isPending,
    isCreatingReport: createReport.isPending,
    isConfirmingReport: confirmReport.isPending,
    isRejectingReport: rejectReport.isPending,
    isDeletingReport: deleteReport.isPending,
    isCreatingMainThread: createMainThread.isPending,
    isSettingMainThread: setAsMainThread.isPending,
  };
};

export const useUserRoleById = (userId: string) => {
  const { data: userRole } = useQuery({
    queryKey: ['user-role', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();

      if (error) return null;
      return data?.role;
    },
    enabled: !!userId
  });

  return {
    userRole,
    isAdmin: userRole === 'admin',
    isMasterAdmin: userRole === 'master_admin'
  };
};
