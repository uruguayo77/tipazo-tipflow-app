import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import UserRoleBadge from './UserRoleBadge';
import type { Database } from '@/integrations/supabase/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useUserStats } from '@/hooks/useUserStats';

type UserRole = Database['public']['Enums']['app_role'];

interface UserProfileCardProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface UserProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  badges: Array<{
    id: string;
    name_en: string;
    name_es: string;
    emoji: string;
    category: string | null;
  }>;
}

const UserProfileCard: React.FC<UserProfileCardProps> = ({
  userId,
  isOpen,
  onClose
}) => {
  const { t, language } = useLanguage();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  
  console.log('🔍 UserProfileCard: userId =', userId, 'isOpen =', isOpen);
  const { level, total_xp, total_reports, total_messages, loading: statsLoading, error: statsError } = useUserStats(userId);
  console.log('📊 UserProfileCard: stats =', { level, total_xp, total_reports, total_messages, statsLoading, statsError });

  useEffect(() => {
    if (isOpen && userId) {
      fetchUserProfile();
      // Тест доступа к user_xp
      testUserXP(userId);
    }
  }, [isOpen, userId]);

  const testUserXP = async (userId: string) => {
    console.log('🧪 Testing user_xp access for userId:', userId);
    try {
      const { data, error } = await supabase
        .from('user_xp')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      
      console.log('🧪 Direct test result:', { data, error });
    } catch (err) {
      console.error('🧪 Direct test error:', err);
    }
  };

  const fetchUserProfile = async () => {
    setLoading(true);
    try {
      // Получаем основную информацию о пользователе
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, bio')
        .eq('id', userId)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        return;
      }

      // Получаем роль пользователя
      const { data: roleData, error: roleError } = await supabase
        .rpc('get_user_role', { _user_id: userId });

      const role = roleData || 'user';

      // Получаем бейджи пользователя
      const { data: badgesData, error: badgesError } = await supabase
        .from('user_badges')
        .select(`
          id,
          badges (
            id,
            name_en,
            name_es,
            emoji,
            category
          )
        `)
        .eq('user_id', userId);

      const badges = badgesData?.map(ub => ub.badges).filter(Boolean) || [];

      setUserProfile({
        id: profileData.id,
        full_name: profileData.full_name,
        avatar_url: profileData.avatar_url,
        bio: profileData.bio,
        role,
        badges
      });

    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!userProfile && !loading) {
    return null;
  }

  const isAdmin = userProfile?.role === 'admin' || userProfile?.role === 'master_admin';
  const isSpecialUser = userProfile?.id === 'bb@bbbbb.cc';
  const shouldHideName = isAdmin || isSpecialUser;
  
  const displayName = shouldHideName ? '' : (userProfile?.full_name || (language === 'es' ? 'Usuario' : 'User'));
  const initials = shouldHideName ? '' : displayName.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[360px] bg-card/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl">
        <div className="flex flex-col items-center space-y-4 p-6">
          {loading ? (
            <div className="animate-pulse space-y-4 w-full">
              <div className="w-20 h-20 bg-gray-600 rounded-full mx-auto"></div>
              <div className="h-4 bg-gray-600 rounded w-3/4 mx-auto"></div>
              <div className="h-3 bg-gray-600 rounded w-1/2 mx-auto"></div>
            </div>
          ) : userProfile ? (
            <>
              {/* Аватар */}
              <div className="relative">
                <Avatar className="w-20 h-20 border-4 border-white/20 shadow-lg">
                  <AvatarImage 
                    src={userProfile.avatar_url || undefined} 
                    alt={shouldHideName ? userProfile.role : displayName}
                  />
                  <AvatarFallback className="bg-gradient-to-br from-gray-600 to-gray-800 text-white text-xl font-bold">
                    {initials || (shouldHideName ? userProfile.role.charAt(0).toUpperCase() : '?')}
                  </AvatarFallback>
                </Avatar>
                
                {/* Индикатор уровня */}
                <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-bold px-2 py-1 rounded-full border-2 border-white/20">
                  {language === 'es' ? 'Niv.' : 'Lvl.'} {statsLoading ? '...' : level}
                </div>
              </div>

              {/* Имя пользователя и роль */}
              <div className="text-center space-y-2 w-full">
                {!shouldHideName && (
                  <h3 className="text-lg font-semibold text-white">
                    {displayName}
                  </h3>
                )}
                
                {/* Роль пользователя */}
                <div className="flex justify-center">
                  <UserRoleBadge role={userProfile.role} size="sm" showIcon={true} />
                </div>
              </div>

              {/* Bio */}
              {userProfile.bio && (
                <div className="w-full">
                  <p className="text-sm text-gray-300 text-center italic bg-white/5 rounded-lg p-3 border border-white/10">
                    "{userProfile.bio}"
                  </p>
                </div>
              )}

              {/* Статистика */}
              <div className="grid grid-cols-3 gap-4 w-full">
                <div className="text-center bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-lg font-bold text-white">
                    {statsLoading ? '...' : total_reports}
                  </div>
                  <div className="text-xs text-gray-400">{t('reports')}</div>
                </div>
                <div className="text-center bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-lg font-bold text-white">
                    {statsLoading ? '...' : total_messages}
                  </div>
                  <div className="text-xs text-gray-400">{t('messages')}</div>
                </div>
                <div className="text-center bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-lg font-bold text-white">
                    {statsLoading ? '...' : total_xp}
                  </div>
                  <div className="text-xs text-gray-400">XP</div>
                </div>
              </div>

              {/* Ошибка статистики */}
              {statsError && (
                <div className="w-full text-center text-red-400 text-sm bg-red-900/20 rounded-lg p-2 border border-red-500/20">
                  {language === 'es' ? 'Error al cargar estadísticas' : 'Error loading stats'}
                </div>
              )}

              {/* Бейджи */}
              {userProfile.badges.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {userProfile.badges.map(badge => (
                    <Badge
                      key={badge.id}
                      className="flex items-center justify-center space-x-1 px-3 py-1 bg-white/10 hover:bg-white/20 text-center"
                    >
                      <span>{badge.emoji}</span>
                      <span>{language === 'es' ? badge.name_es : badge.name_en}</span>
                    </Badge>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserProfileCard; 