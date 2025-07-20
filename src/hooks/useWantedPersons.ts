
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';

type WantedPerson = Tables<'wanted_persons'>;

export const useWantedPersons = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const wantedPersons = useQuery({
    queryKey: ['wanted_persons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('wanted_persons')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as WantedPerson[];
    },
    enabled: !!user,
  });

  const addWantedPerson = useMutation({
    mutationFn: async (personData: Omit<WantedPerson, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('wanted_persons')
        .insert({
          ...personData,
          user_id: user.id
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wanted_persons'] });
    },
  });

  const updateWantedPerson = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WantedPerson> & { id: string }) => {
      const { data, error } = await supabase
        .from('wanted_persons')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wanted_persons'] });
    },
  });

  const deleteWantedPerson = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('wanted_persons')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wanted_persons'] });
    },
  });

  return {
    wantedPersons: wantedPersons.data || [],
    isLoading: wantedPersons.isLoading,
    error: wantedPersons.error,
    addWantedPerson,
    updateWantedPerson,
    deleteWantedPerson,
    isAdding: addWantedPerson.isPending,
    isUpdating: updateWantedPerson.isPending,
    isDeleting: deleteWantedPerson.isPending,
  };
};
