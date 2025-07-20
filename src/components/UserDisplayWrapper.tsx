import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import UserRoleBadge from './UserRoleBadge';
import UserProfileCard from './UserProfileCard';
import type { Database } from '@/integrations/supabase/types';

type UserRole = Database['public']['Enums']['app_role'];

interface UserDisplayWrapperProps {
  userId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

interface UserProfile {
  full_name: string | null;
  role: UserRole;
}

const UserDisplayWrapper: React.FC<UserDisplayWrapperProps> = ({ 
  userId, 
  size = 'sm', 
  showIcon = true,
  className 
}) => {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProfileCardOpen, setIsProfileCardOpen] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        // Получаем роль пользователя
        const { data: roleData, error: roleError } = await supabase
          .rpc('get_user_role', { _user_id: userId });

        if (roleError) {
          console.error('Error fetching user role:', roleError);
          setUserProfile({ full_name: null, role: 'user' });
          setLoading(false);
          return;
        }

        const role = roleData || 'user';

        // Если это админ или мастер-админ, нам не нужно имя
        if (role === 'admin' || role === 'master_admin') {
          setUserProfile({ full_name: null, role });
          setLoading(false);
          return;
        }

        // Для обычных пользователей получаем full_name из профиля
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', userId)
          .single();

        if (profileError) {
          console.error('Error fetching user profile:', profileError);
          setUserProfile({ full_name: null, role });
        } else {
          setUserProfile({
            full_name: profileData.full_name,
            role
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setUserProfile({ full_name: null, role: 'user' });
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [userId]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsProfileCardOpen(true);
  };

  if (loading) {
    return null;
  }

  if (!userProfile) {
    return null;
  }

  // Для админов и мастер-админов показываем только бейдж
  if (userProfile.role === 'admin' || userProfile.role === 'master_admin') {
    return (
      <>
        <div className={className} onClick={handleClick}>
          <div className="cursor-pointer">
            <UserRoleBadge role={userProfile.role} size={size} showIcon={showIcon} />
          </div>
        </div>
        <UserProfileCard
          userId={userId}
          isOpen={isProfileCardOpen}
          onClose={() => setIsProfileCardOpen(false)}
        />
      </>
    );
  }

  // Для обычных пользователей показываем реальное имя из профиля в виде бейджа
  const displayName = userProfile.full_name || 'Пользователь';

  // Определяем размеры для бейджа
  const sizeClasses = {
    xs: 'px-2 py-0.5 text-xs',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  return (
    <>
      <div className={className} onClick={handleClick}>
        <div 
          className={`
            inline-flex items-center gap-1.5 rounded-full font-medium cursor-pointer
            bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600
            text-white shadow-sm border border-gray-400/20
            hover:from-gray-500 hover:via-gray-400 hover:to-gray-500
            transition-all duration-200
            ${sizeClasses[size]}
          `}
        >
          {showIcon && (
            <svg className="w-3 h-3 opacity-80" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          )}
          <span className="truncate max-w-[120px]">
            {displayName}
          </span>
        </div>
      </div>
      <UserProfileCard
        userId={userId}
        isOpen={isProfileCardOpen}
        onClose={() => setIsProfileCardOpen(false)}
      />
    </>
  );
};

export default UserDisplayWrapper; 