import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import UserRoleBadge from './UserRoleBadge';
import type { Database } from '@/integrations/supabase/types';

type UserRole = Database['public']['Enums']['app_role'];

interface UserRoleBadgeWrapperProps {
  userId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

const UserRoleBadgeWrapper: React.FC<UserRoleBadgeWrapperProps> = ({ 
  userId, 
  size = 'sm', 
  showIcon = true,
  className 
}) => {
  const [userRole, setUserRole] = useState<UserRole>('user');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const { data, error } = await supabase
          .rpc('get_user_role', { _user_id: userId });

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

    if (userId) {
      fetchUserRole();
    } else {
      setLoading(false);
    }
  }, [userId]);

  if (loading) {
    return null;
  }

  return (
    <div className={className}>
      <UserRoleBadge role={userRole} size={size} showIcon={showIcon} />
    </div>
  );
};

export default UserRoleBadgeWrapper;
export { UserRoleBadgeWrapper }; 