import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Database } from '@/integrations/supabase/types';

type UserRole = Database['public']['Enums']['app_role'];

export const useUserRole = () => {
  const { user } = useAuth();
  const [userRole, setUserRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setUserRole('user');
      setLoading(false);
      return;
    }

    const fetchUserRole = async () => {
      try {
        const { data, error } = await supabase
          .rpc('get_user_role', { _user_id: user.id });

        if (error) {
          console.error('Error fetching user role:', error);
          setUserRole('user');
        } else {
          setUserRole(data || 'user');
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        setUserRole('user');
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, [user]);

  // Функции для проверки прав
  const isAdmin = () => userRole === 'admin' || userRole === 'master_admin';
  const isMasterAdmin = () => userRole === 'master_admin';
  const isUser = () => userRole === 'user';

  // Функции для проверки прав на удаление
  const canDeleteIncident = (incidentUserId?: string) => {
    if (!user) return false;
    // Администраторы могут удалять любые инциденты
    if (isAdmin()) return true;
    // Обычные пользователи могут удалять только свои
    return user.id === incidentUserId;
  };

  const canDeleteMessage = (messageUserId?: string) => {
    if (!user) return false;
    // Администраторы могут удалять любые сообщения
    if (isAdmin()) return true;
    // Обычные пользователи могут удалять только свои
    return user.id === messageUserId;
  };

  const canDeleteThread = (threadCreatorId?: string) => {
    if (!user) return false;
    // Администраторы могут удалять любые треды
    if (isAdmin()) return true;
    // Обычные пользователи могут удалять только свои
    return user.id === threadCreatorId;
  };

  const canDeleteWantedPerson = (wantedPersonUserId?: string) => {
    if (!user) return false;
    // Администраторы могут удалять любые объявления о розыске
    if (isAdmin()) return true;
    // Обычные пользователи могут удалять только свои
    return user.id === wantedPersonUserId;
  };

  const canDeleteCommunityReport = (reportUserId?: string) => {
    if (!user) return false;
    // Администраторы могут удалять любые отчеты сообщества
    if (isAdmin()) return true;
    // Обычные пользователи могут удалять только свои
    return user.id === reportUserId;
  };

  // Функция для управления ролями других пользователей
  const canManageUserRole = (targetUserRole: UserRole) => {
    if (!user) return false;
    
    // Мастер админ может управлять всеми ролями
    if (isMasterAdmin()) return true;
    
    // Админ может управлять только обычными пользователями
    if (isAdmin() && targetUserRole === 'user') return true;
    
    // Админ НЕ может удалять мастер админов
    if (isAdmin() && targetUserRole === 'master_admin') return false;
    
    return false;
  };

  const canDeleteUser = (targetUserRole: UserRole) => {
    if (!user) return false;
    
    // Мастер админ может удалять всех, включая админов
    if (isMasterAdmin()) return true;
    
    // Админ может удалять только обычных пользователей
    if (isAdmin() && targetUserRole === 'user') return true;
    
    // Админ НЕ может удалять мастер админов и других админов
    return false;
  };

  return {
    userRole,
    loading,
    isAdmin,
    isMasterAdmin,
    isUser,
    canDeleteIncident,
    canDeleteMessage,
    canDeleteThread,
    canDeleteWantedPerson,
    canDeleteCommunityReport,
    canManageUserRole,
    canDeleteUser
  };
}; 