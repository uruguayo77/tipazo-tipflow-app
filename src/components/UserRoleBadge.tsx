import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Crown, Shield, User } from 'lucide-react';

type UserRole = 'user' | 'admin' | 'master_admin';

interface UserRoleBadgeProps {
  role: UserRole;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const UserRoleBadge: React.FC<UserRoleBadgeProps> = ({ 
  role, 
  size = 'sm', 
  showIcon = true 
}) => {
  // Роли всегда отображаются на английском языке независимо от выбранного языка интерфейса
  const getRoleConfig = (role: UserRole) => {
    const iconSize = size === 'xs' ? 'w-2 h-2' : 'w-3 h-3';
    
    switch (role) {
      case 'master_admin':
        return {
          label: 'Master Admin', // Фиксированное английское название
          className: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-yellow-400',
          icon: <Crown className={iconSize} />
        };
      case 'admin':
        return {
          label: 'Admin', // Фиксированное английское название
          className: 'bg-gradient-to-r from-blue-600 to-purple-600 text-white border-blue-400',
          icon: <Shield className={iconSize} />
        };
      case 'user':
      default:
        return {
          label: 'User', // Фиксированное английское название
          className: 'bg-gray-600 text-white border-gray-500',
          icon: <User className={iconSize} />
        };
    }
  };

  const config = getRoleConfig(role);
  const sizeClass = size === 'lg' ? 'text-sm px-3 py-1' : 
                   size === 'md' ? 'text-xs px-2 py-1' : 
                   size === 'xs' ? 'text-[8px] px-1 py-0.5' :
                   'text-[10px] px-1 py-0.5 sm:text-xs sm:px-1.5';

  return (
    <Badge 
      className={`${config.className} ${sizeClass} flex items-center gap-1 font-medium whitespace-nowrap`}
      variant="outline"
    >
      {showIcon && config.icon}
      {config.label}
    </Badge>
  );
};

export default UserRoleBadge;
