import { supabase } from '../integrations/supabase/client';

export async function getCurrentUserId(): Promise<string | null> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      console.error('Error getting user:', error);
      return null;
    }
    return user?.id ?? null;
  } catch (error) {
    console.error('Unexpected error in getCurrentUserId:', error);
    return null;
  }
} 