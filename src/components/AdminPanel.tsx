import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { OptimizedInput as Input } from './ui/optimized-input';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  Users, 
  Shield, 
  UserPlus, 
  Settings, 
  Search,
  MoreVertical,
  Trash2,
  Edit,
  Crown,
  UserCheck,
  Info,
  Calendar,
  Mail,
  Phone,
  Star,
  Zap,
  Brain,
  Bell
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useUserRole } from '../hooks/useUserRole';
import { XPService } from '../services/xpService';
import { BadgeService } from '../services/badgeService';
import { AdminService } from '../services/adminService';
import { AIAnalyticsAdminDashboard } from './AIAnalyticsAdminDashboard';
import { testPushNotifications } from "../services/testPushNotifications";

interface User {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  is_premium: boolean;
  premium_until: string | null;
  created_at: string;
  last_sign_in: string | null;
  is_blocked: boolean;
  blocked_until: string | null;
  total_xp?: number;
  current_level?: number;
}

interface UserXPData {
  totalXP: number;
  level: number;
  levelName: string;
  emoji: string;
  xpToNextLevel: number;
  badges: Array<{
    id: string;
    name: string;
    emoji: string;
    description: string;
    rarity: string;
    earnedAt: Date;
  }>;
}

interface AdminPanelProps {
  onBack: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { isMasterAdmin } = useUserRole();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPushTesting, setIsPushTesting] = useState(false);

  // --- ОПТИМИЗАЦИЯ ВВОДА ---
  const [searchTerm, setSearchTerm] = useState(''); // Основное состояние для поиска
  const [inputSearchTerm, setInputSearchTerm] = useState(''); // Локальное состояние для UI
  const [newAdminEmail, setNewAdminEmail] = useState(''); // Основное состояние для email
  const [inputNewAdminEmail, setInputNewAdminEmail] = useState(''); // Локальное состояние для UI

  // Debounce-эффект для поля поиска
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm(inputSearchTerm);
    }, 300);
    return () => clearTimeout(handler);
  }, [inputSearchTerm]);

  // Debounce-эффект для поля email нового админа
  useEffect(() => {
    const handler = setTimeout(() => {
      setNewAdminEmail(inputNewAdminEmail);
    }, 300);
    return () => clearTimeout(handler);
  }, [inputNewAdminEmail]);
  // --- КОНЕЦ ОПТИМИЗАЦИИ ВВОДА ---

  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [blockDuration, setBlockDuration] = useState<'temporary' | 'permanent'>('temporary');
  const [blockUntilDate, setBlockUntilDate] = useState<string>('');
  const [userDetailsOpen, setUserDetailsOpen] = useState(false);
  const [userXPData, setUserXPData] = useState<UserXPData | null>(null);
  const [loadingXP, setLoadingXP] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    admins: 0,
    masterAdmins: 0,
    premiumUsers: 0,
    activeToday: 0
  });
  const [showAIAnalytics, setShowAIAnalytics] = useState(false);

  useEffect(() => {
    loadUsers();
    loadStats();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      const adminService = AdminService.getInstance();
      const usersData = await adminService.getUsers();
      
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const adminService = AdminService.getInstance();
      const statistics = await adminService.getStatistics();
      
      setStats({
        totalUsers: statistics.totalUsers,
        admins: statistics.admins,
        masterAdmins: statistics.masterAdmins,
        premiumUsers: statistics.premiumUsers,
        activeToday: statistics.activeToday
      });
    } catch (error) {
      console.error('Error loading stats:', error);
      toast.error('Ошибка загрузки статистики');
      
      // В случае ошибки устанавливаем минимальные значения
      setStats({
        totalUsers: 0,
        admins: 0,
        masterAdmins: 0,
        premiumUsers: 0,
        activeToday: 0
      });
    }
  };

  const handleTestPushNotifications = async () => {
    try {
      setIsPushTesting(true);
      toast.success('🧪 Тестирование', {
        description: 'Отправляем тестовое уведомление...'
      });

      await testPushNotifications();
      
      toast.success('✅ Тест завершён', {
        description: 'Проверьте консоль для подробных результатов'
      });
    } catch (error) {
      console.error('Error testing push notifications:', error);
      toast.error('❌ Ошибка теста', {
        description: 'Ошибка при тестировании уведомлений'
      });
    } finally {
      setIsPushTesting(false);
    }
  };

  const blockUser = async (userId: string, until?: string) => {
    try {
      const adminService = AdminService.getInstance();
      await adminService.blockUser(userId, until);

      toast.success(until ? 'Пользователь временно заблокирован' : 'Пользователь заблокирован');
      loadUsers();
    } catch (error) {
      console.error('Error blocking user:', error);
      toast.error('Ошибка при блокировке пользователя');
    }
  };

  const unblockUser = async (userId: string) => {
    try {
      const adminService = AdminService.getInstance();
      await adminService.unblockUser(userId);

      toast.success('Пользователь разблокирован');
      loadUsers();
    } catch (error) {
      console.error('Error unblocking user:', error);
      toast.error('Ошибка при разблокировке пользователя');
    }
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm('Вы уверены, что хотите удалить этого пользователя? Это действие нельзя отменить.')) {
      return;
    }

    try {
      const adminService = AdminService.getInstance();
      await adminService.deleteUser(userId);

      toast.success('Пользователь и все его данные удалены');
      loadUsers();
      loadStats();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Ошибка удаления пользователя');
    }
  };

  const addAdmin = async () => {
    if (!newAdminEmail.trim()) {
      toast.error('Введите email пользователя');
      return;
    }

    try {
      const adminService = AdminService.getInstance();
      await adminService.addAdmin(newAdminEmail.trim());

      toast.success('Пользователь назначен администратором');
      setNewAdminEmail('');
      setInputNewAdminEmail(''); // Сброс локального состояния
      setIsAddAdminOpen(false);
      loadUsers();
      loadStats();
    } catch (error) {
      console.error('Error adding admin:', error);
      toast.error(error instanceof Error ? error.message : 'Ошибка назначения администратора');
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'master_admin':
        return <Badge className="bg-purple-600 text-white"><Crown className="w-3 h-3 mr-1" />Мастер Админ</Badge>;
      case 'admin':
        return <Badge className="bg-blue-600 text-white"><Shield className="w-3 h-3 mr-1" />Админ</Badge>;
      default:
        return <Badge variant="secondary">Пользователь</Badge>;
    }
  };

  const getPremiumBadge = (isPremium: boolean, premiumUntil?: string | null) => {
    if (!isPremium) return null;
    
    const isExpired = premiumUntil && new Date(premiumUntil) < new Date();
    if (isExpired) return null;
    
    return <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white ml-1">
      <Star className="w-3 h-3 mr-1" />PRO
    </Badge>;
  };

  const getUserInitials = (name: string | null, email: string) => {
    if (name) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  };

  const getGroupType = (user: User) => {
    if (user.role === 'master_admin' || user.role === 'admin') return 'admin';
    if (user.is_premium && user.premium_until && new Date(user.premium_until) > new Date()) return 'premium';
    return 'regular';
  };

  const getUserOnlineStatus = (user: User) => {
    // Симулируем онлайн статус на основе last_sign_in и ID пользователя
    if (!user.last_sign_in) return false;
    
    const lastSignIn = new Date(user.last_sign_in);
    const now = new Date();
    const timeDiff = now.getTime() - lastSignIn.getTime();
    const minutesDiff = timeDiff / (1000 * 60);
    
    // Пользователь считается онлайн если заходил в последние 30 минут
    // Добавляем некоторую рандомность для демонстрации
    const baseOnline = minutesDiff < 30;
    const userIdHash = user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const randomFactor = (userIdHash % 100) / 100;
    
    return baseOnline || randomFactor > 0.7;
  };

  const loadUserXPData = async (userId: string) => {
    try {
      setLoadingXP(true);
      console.log('🔍 Loading XP data for user:', userId);
      
      // Находим пользователя в уже загруженном списке
      const user = users.find(u => u.id === userId);
      
      if (user && user.total_xp !== undefined && user.current_level !== undefined) {
        console.log('📊 Using cached XP data from user list');
        
        // Используем XP данные из списка пользователей
        const xpService = XPService.getInstance();
        const badgeService = BadgeService.getInstance();
        
        const totalXP = user.total_xp || 0;
        const currentLevel = user.current_level || 1;
        const userLevel = xpService.getLevelByXP(totalXP);
        const progressInfo = xpService.getProgressToNextLevel(totalXP, currentLevel);
        const xpToNext = progressInfo.nextLevelXP - progressInfo.currentLevelXP;
        
        // Загружаем только бейджи отдельно
        const { data: badgesData, error: badgesError } = await supabase
          .from('user_badges')
          .select('*')
          .eq('user_id', userId);

        console.log('🏆 Badges result:', { badgesData, badgesError });

        const userBadges = await Promise.all(
          badgesData?.map(async (badge) => {
            const badgeInfo = await badgeService.getBadgeInfo(badge.badge_id);
            return {
              id: badge.badge_id,
              name: badgeInfo?.name || badge.badge_id,
              emoji: badgeInfo?.emoji || '🏆',
              description: badgeInfo?.description || 'Achievement unlocked',
              rarity: badgeInfo?.rarity || 'common',
              earnedAt: new Date(badge.awarded_at)
            };
          }) || []
        );

        const finalUserXPData = {
          totalXP,
          level: userLevel.level,
          levelName: userLevel.name,
          emoji: userLevel.emoji,
          xpToNextLevel: Math.max(0, xpToNext),
          badges: userBadges
        };

        console.log('✅ Final XP data:', finalUserXPData);
        setUserXPData(finalUserXPData);
        return;
      }
      
      // Fallback: загружаем XP данные отдельно (если не найдены в списке)
      console.log('🔄 Loading XP data from database...');
      
      const { data: xpData, error: xpError } = await supabase
        .from('user_xp')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (xpError && xpError.code !== 'PGRST116') {
        console.error('❌ XP Error:', xpError);
        throw xpError;
      }

      const { data: badgesData, error: badgesError } = await supabase
        .from('user_badges')
        .select('*')
        .eq('user_id', userId);

      if (badgesError) {
        console.error('❌ Badges Error:', badgesError);
      }

      const xpService = XPService.getInstance();
      const badgeService = BadgeService.getInstance();
      
      const totalXP = xpData?.total_xp || 0;
      const currentLevel = xpData?.current_level || 1;
      const userLevel = xpService.getLevelByXP(totalXP);
      const progressInfo = xpService.getProgressToNextLevel(totalXP, currentLevel);
      const xpToNext = progressInfo.nextLevelXP - progressInfo.currentLevelXP;
      
      const userBadges = await Promise.all(
        badgesData?.map(async (badge) => {
          const badgeInfo = await badgeService.getBadgeInfo(badge.badge_id);
          return {
            id: badge.badge_id,
            name: badgeInfo?.name || badge.badge_id,
            emoji: badgeInfo?.emoji || '🏆',
            description: badgeInfo?.description || 'Achievement unlocked',
            rarity: badgeInfo?.rarity || 'common',
            earnedAt: new Date(badge.awarded_at)
          };
        }) || []
      );

      const finalUserXPData = {
        totalXP,
        level: userLevel.level,
        levelName: userLevel.name,
        emoji: userLevel.emoji,
        xpToNextLevel: Math.max(0, xpToNext),
        badges: userBadges
      };

      setUserXPData(finalUserXPData);
    } catch (error) {
      console.error('💥 Critical error loading user XP data:', error);
      
      // Если ошибка или нет данных, показываем начальные значения
      const xpService = XPService.getInstance();
      const startingLevel = xpService.getLevelByXP(0);
      const startingProgress = xpService.getProgressToNextLevel(0, 1);
      
      const fallbackData = {
        totalXP: 0,
        level: startingLevel.level,
        levelName: startingLevel.name,
        emoji: startingLevel.emoji,
        xpToNextLevel: startingProgress.nextLevelXP,
        badges: []
      };

      console.log('🔄 Using fallback XP data:', fallbackData);
      setUserXPData(fallbackData);
    } finally {
      setLoadingXP(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'all' || user.role === selectedRole;
    const matchesGroup = selectedGroup === 'all' || getGroupType(user) === selectedGroup;
    return matchesSearch && matchesRole && matchesGroup;
  });

  const groupedUsers = {
    admin: filteredUsers.filter(user => getGroupType(user) === 'admin'),
    premium: filteredUsers.filter(user => getGroupType(user) === 'premium'),
    regular: filteredUsers.filter(user => getGroupType(user) === 'regular')
  };

  const BlockUserDialog = () => (
    <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Блокировка пользователя</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex flex-col space-y-2">
            <Label>Тип блокировки</Label>
            <Select
              value={blockDuration}
              onValueChange={(value: 'temporary' | 'permanent') => setBlockDuration(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Выберите тип блокировки" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="temporary">Временная</SelectItem>
                <SelectItem value="permanent">Постоянная</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {blockDuration === 'temporary' && (
            <div className="flex flex-col space-y-2">
              <Label>Дата разблокировки</Label>
              <Input
                type="datetime-local"
                value={blockUntilDate}
                onChange={(e) => setBlockUntilDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <Button
              variant="outline"
              onClick={() => setBlockDialogOpen(false)}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedUser) {
                  blockUser(selectedUser.id, blockDuration === 'temporary' ? blockUntilDate : undefined);
                  setBlockDialogOpen(false);
                }
              }}
            >
              Заблокировать
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  const UserDetailsDialog = () => (
    <Dialog open={userDetailsOpen} onOpenChange={setUserDetailsOpen}>
      <DialogContent className="bg-card border-border max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">User Details</DialogTitle>
        </DialogHeader>
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={selectedUser.avatar_url || ''} />
                <AvatarFallback className="bg-blue-600 text-white text-xl">
                  {getUserInitials(selectedUser.full_name, selectedUser.email)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {selectedUser.full_name || 'No name'}
                </h3>
                {getRoleBadge(selectedUser.role || 'user')}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-2 text-gray-400">
                <Mail className="w-4 h-4" />
                <span>{selectedUser.email}</span>
              </div>
              
              {selectedUser.phone && (
                <div className="flex items-center space-x-2 text-gray-400">
                  <Phone className="w-4 h-4" />
                  <span>{selectedUser.phone}</span>
                </div>
              )}

              <div className="flex items-center space-x-2 text-gray-400">
                <Calendar className="w-4 h-4" />
                <span>Registered: {new Date(selectedUser.created_at).toLocaleDateString()}</span>
              </div>

              <div className="flex items-center space-x-2 text-gray-400">
                <Shield className="w-4 h-4" />
                <span>Status: {selectedUser.is_blocked ? 
                  (selectedUser.blocked_until ? 
                    `Blocked until ${new Date(selectedUser.blocked_until).toLocaleDateString()}` : 
                    'Permanently blocked') : 
                  'Active'}</span>
              </div>

              {selectedUser.last_sign_in && (
                <div className="flex items-center space-x-2 text-gray-400">
                  <div className={`w-3 h-3 rounded-full ${
                    getUserOnlineStatus(selectedUser) ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <span>
                    {getUserOnlineStatus(selectedUser) ? 'Online' : 'Offline'} • 
                    Last seen: {new Date(selectedUser.last_sign_in).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            {/* XP & Level Information */}
            <div className="border-t border-border pt-4">
              <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                XP & Level Information
              </h4>
              
              {loadingXP ? (
                <div className="text-gray-400 text-sm">Loading XP data...</div>
              ) : userXPData ? (
                <div className="space-y-3">
                  {/* Level Badge */}
                  <div className="flex items-center gap-3">
                    <Badge className="bg-gradient-to-r from-purple-500 to-blue-600 text-white px-3 py-1">
                      <span className="mr-1">{userXPData.emoji}</span>
                      Lvl {userXPData.level}
                    </Badge>
                    <div>
                      <div className="text-white font-medium">{userXPData.levelName}</div>
                      <div className="text-gray-400 text-sm">{userXPData.totalXP.toLocaleString()} XP total</div>
                    </div>
                  </div>

                  {/* Progress to next level */}
                  {userXPData.level < 50 && (
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-400">Progress to Level {userXPData.level + 1}</span>
                        <span className="text-gray-400">{userXPData.xpToNextLevel} XP needed</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                          style={{ 
                            width: `${Math.max(10, 100 - (userXPData.xpToNextLevel / 500) * 100)}%` 
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Badges */}
                  {userXPData.badges.length > 0 && (
                    <div>
                      <div className="text-gray-400 text-sm mb-2">Earned Badges ({userXPData.badges.length})</div>
                      <div className="flex flex-wrap gap-2">
                        {userXPData.badges.map((badge) => (
                          <div
                            key={badge.id}
                            className="flex items-center gap-1 bg-dark/50 rounded-lg px-2 py-1 border border-border"
                            title={`${badge.description} • Earned: ${badge.earnedAt.toLocaleDateString()}`}
                          >
                            <span className="text-sm">{badge.emoji}</span>
                            <span className="text-xs text-gray-300">{badge.name}</span>
                            <Badge 
                              className={`text-xs px-1 py-0 ${
                                badge.rarity === 'legendary' ? 'bg-yellow-600' :
                                badge.rarity === 'epic' ? 'bg-purple-600' :
                                badge.rarity === 'rare' ? 'bg-blue-600' :
                                badge.rarity === 'uncommon' ? 'bg-green-600' :
                                'bg-gray-600'
                              }`}
                            >
                              {badge.rarity}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-gray-400 text-sm">No XP data available</div>
              )}
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setUserDetailsOpen(false);
                  setUserXPData(null);
                }}
                className="text-gray-400 hover:text-white"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  const renderUserActions = (user: User) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem 
          onClick={() => {
            setSelectedUser(user);
            setUserDetailsOpen(true);
            loadUserXPData(user.id);
          }}
        >
          <Info className="w-4 h-4 mr-2" />
          View Details
        </DropdownMenuItem>
        {user.is_blocked ? (
          <DropdownMenuItem onClick={() => unblockUser(user.id)}>
            <UserCheck className="w-4 h-4 mr-2" />
            Unblock
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem 
            onClick={() => {
              setSelectedUser(user);
              setBlockDialogOpen(true);
            }}
          >
            <Shield className="w-4 h-4 mr-2" />
            Block
          </DropdownMenuItem>
        )}
        <DropdownMenuItem 
          onClick={() => deleteUser(user.id)}
          className="text-red-500"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-dark p-4 flex items-center justify-center">
        <div className="text-white">Загрузка...</div>
      </div>
    );
  }

  if (showAIAnalytics) {
    return <AIAnalyticsAdminDashboard onClose={() => setShowAIAnalytics(false)} />;
  }

  return (
    <div className="min-h-screen bg-dark p-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="text-white hover:bg-dark-light"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p className="text-gray-400">User and Role Management</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isMasterAdmin && (
            <Button 
              className="bg-purple-600 hover:bg-purple-700 text-white"
              onClick={() => setShowAIAnalytics(true)}
            >
              <Brain className="w-4 h-4 mr-2" />
              Открыть панель AI-аналитики
            </Button>
          )}
        <Shield className="h-8 w-8 text-blue-500" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card
          className="profile-card-neumorph"
          style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-400">Total Users</p>
                <p className="text-xl font-bold text-white">{stats.totalUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="profile-card-neumorph"
          style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-400">Admins</p>
                <p className="text-xl font-bold text-white">{stats.admins}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="profile-card-neumorph"
          style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-purple-500" />
              <div>
                <p className="text-sm text-gray-400">Master Admins</p>
                <p className="text-xl font-bold text-white">{stats.masterAdmins}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="profile-card-neumorph"
          style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-gray-400">Premium Users</p>
                <p className="text-xl font-bold text-white">{stats.premiumUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="profile-card-neumorph"
          style={{
            borderRadius: '14px',
            background: '#1e2327',
            boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
            border: '1px solid #23272b'
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-gray-400">Active Today</p>
                <p className="text-xl font-bold text-white">{stats.activeToday}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Push Notifications Testing Section */}
      <Card className="bg-card/90 border-border mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Bell className="h-5 w-5" />
            Push Уведомления
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleTestPushNotifications}
              disabled={isPushTesting}
              className="flex items-center gap-2"
            >
              <Bell className="h-4 w-4" />
              {isPushTesting ? "Тестирование..." : "Тест уведомлений"}
            </Button>
          </div>
          
          <div className="text-sm text-gray-400">
            <p>• <strong>Автоматическая регистрация:</strong> FCM токен создается автоматически при входе в приложение</p>
            <p>• <strong>Тест уведомлений:</strong> Отправить тестовое push уведомление для проверки работы системы</p>
          </div>
        </CardContent>
      </Card>

      {/* Controls */}
      <Card className="bg-card/90 border-border mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                textType="search"
                placeholder={t('searchByEmailOrName')}
                value={inputSearchTerm}
                onChange={(e) => setInputSearchTerm(e.target.value)}
                className="bg-background text-foreground pl-10"
              />
            </div>
            
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="w-40 bg-dark-light border-border text-white">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="user">Users</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
                <SelectItem value="master_admin">Master Admins</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedGroup} onValueChange={setSelectedGroup}>
              <SelectTrigger className="w-40 bg-dark-light border-border text-white">
                <SelectValue placeholder="Group" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Groups</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
                <SelectItem value="regular">Regular</SelectItem>
              </SelectContent>
            </Select>

            {isMasterAdmin && (
              <Dialog open={isAddAdminOpen} onOpenChange={setIsAddAdminOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Admin
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-white">Assign Administrator</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="email">Email пользователя</Label>
                      <Input
                        id="email"
                        value={inputNewAdminEmail}
                        onChange={(e) => setInputNewAdminEmail(e.target.value)}
                        placeholder="user@example.com"
                      />
                    </div>
                    <Button onClick={addAdmin} disabled={!newAdminEmail.trim()}>Добавить администратора</Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Users List with Groups */}
      {selectedGroup === 'all' ? (
        <>
          {/* Admin Group */}
          {groupedUsers.admin.length > 0 && (
            <Card
              className="profile-card-neumorph mb-4"
              style={{
                borderRadius: '14px',
                background: '#1e2327',
                boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
                border: '1px solid #23272b'
              }}
            >
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-500" />
                  Administrators ({groupedUsers.admin.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-2">
                  {groupedUsers.admin.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 hover:bg-dark-light transition-colors border-b border-border last:border-b-0">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={user.avatar_url || ''} />
                            <AvatarFallback className="bg-blue-600 text-white">
                              {getUserInitials(user.full_name, user.email)}
                            </AvatarFallback>
                          </Avatar>
                          {/* Online Status Indicator - Green for online, Red for offline */}
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-dark rounded-full ${
                            getUserOnlineStatus(user) ? 'bg-green-500' : 'bg-red-500'
                          }`}></div>
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-white font-medium">
                              {user.full_name || 'No name'}
                            </span>
                            {getRoleBadge(user.role || 'user')}
                            {getPremiumBadge(user.is_premium || false, user.premium_until)}
                          </div>
                          <p className="text-sm text-gray-400">{user.email}</p>
                          <p className="text-xs text-gray-500">
                            Registered: {new Date(user.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {renderUserActions(user)}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Premium Group */}
          {groupedUsers.premium.length > 0 && (
            <Card
              className="profile-card-neumorph mb-4"
              style={{
                borderRadius: '14px',
                background: '#1e2327',
                boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
                border: '1px solid #23272b'
              }}
            >
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500" />
                  Premium Users ({groupedUsers.premium.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-2">
                  {groupedUsers.premium.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-4 hover:bg-dark-light transition-colors border-b border-border last:border-b-0">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={user.avatar_url || ''} />
                            <AvatarFallback className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
                              {getUserInitials(user.full_name, user.email)}
                            </AvatarFallback>
                          </Avatar>
                          {/* Online Status Indicator */}
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-dark rounded-full ${
                            getUserOnlineStatus(user) ? 'bg-green-500' : 'bg-red-500'
                          }`}></div>
                        </div>
                       
                       <div>
                         <div className="flex items-center gap-2">
                           <span className="text-white font-medium">
                             {user.full_name || 'No name'}
                           </span>
                           {getRoleBadge(user.role || 'user')}
                           {getPremiumBadge(user.is_premium || false, user.premium_until)}
                         </div>
                         <p className="text-sm text-gray-400">{user.email}</p>
                         <p className="text-xs text-gray-500">
                           Registered: {new Date(user.created_at).toLocaleDateString()} 
                           {user.premium_until && (
                             <span className="text-yellow-400 ml-2">
                               • Premium until {new Date(user.premium_until).toLocaleDateString()}
                             </span>
                           )}
                         </p>
                       </div>
                     </div>

                     {renderUserActions(user)}
                   </div>
                 ))}
               </div>
             </CardContent>
           </Card>
         )}

         {/* Regular Users Group */}
         {groupedUsers.regular.length > 0 && (
           <Card
             className="profile-card-neumorph"
             style={{
               borderRadius: '14px',
               background: '#1e2327',
               boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
               border: '1px solid #23272b'
             }}
           >
             <CardHeader>
               <CardTitle className="text-white flex items-center gap-2">
                 <Users className="h-5 w-5 text-blue-500" />
                 Regular Users ({groupedUsers.regular.length})
               </CardTitle>
             </CardHeader>
             <CardContent className="p-0">
               <div className="space-y-2">
                 {groupedUsers.regular.map((user) => (
                   <div key={user.id} className="flex items-center justify-between p-4 hover:bg-dark-light transition-colors border-b border-border last:border-b-0">
                     <div className="flex items-center gap-3">
                       <div className="relative">
                         <Avatar className="h-10 w-10">
                           <AvatarImage src={user.avatar_url || ''} />
                           <AvatarFallback className="bg-gray-600 text-white">
                             {getUserInitials(user.full_name, user.email)}
                           </AvatarFallback>
                         </Avatar>
                         {/* Online Status Indicator */}
                         <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-dark rounded-full ${
                           getUserOnlineStatus(user) ? 'bg-green-500' : 'bg-red-500'
                         }`}></div>
                       </div>
                      
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium">
                            {user.full_name || 'No name'}
                          </span>
                          {getRoleBadge(user.role || 'user')}
                        </div>
                        <p className="text-sm text-gray-400">{user.email}</p>
                        <p className="text-xs text-gray-500">
                          Registered: {new Date(user.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {renderUserActions(user)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </>
    ) : (
      /* Single Group View */
      <Card
        className="profile-card-neumorph"
        style={{
          borderRadius: '14px',
          background: '#1e2327',
          boxShadow: 'inset -5px 5px 9px #14171a, inset 5px -5px 9px #282f34',
          border: '1px solid #23272b'
        }}
      >
        <CardHeader>
          <CardTitle className="text-white">
            {selectedGroup === 'admin' && 'Administrators'}
            {selectedGroup === 'premium' && 'Premium Users'}
            {selectedGroup === 'regular' && 'Regular Users'}
            {' '}({filteredUsers.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="space-y-2">
            {filteredUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-4 hover:bg-dark-light transition-colors border-b border-border last:border-b-0">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.avatar_url || ''} />
                      <AvatarFallback className={
                        getGroupType(user) === 'admin' ? "bg-blue-600 text-white" :
                        getGroupType(user) === 'premium' ? "bg-gradient-to-r from-yellow-500 to-orange-500 text-white" :
                        "bg-gray-600 text-white"
                      }>
                        {getUserInitials(user.full_name, user.email)}
                      </AvatarFallback>
                    </Avatar>
                    {/* Online Status Indicator */}
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 border-2 border-dark rounded-full ${
                      getUserOnlineStatus(user) ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                  </div>
                 
                 <div>
                   <div className="flex items-center gap-2">
                     <span className="text-white font-medium">
                       {user.full_name || 'No name'}
                     </span>
                     {getRoleBadge(user.role || 'user')}
                     {getPremiumBadge(user.is_premium || false, user.premium_until)}
                   </div>
                   <p className="text-sm text-gray-400">{user.email}</p>
                   <p className="text-xs text-gray-500">
                     Registered: {new Date(user.created_at).toLocaleDateString()}
                     {user.premium_until && getGroupType(user) === 'premium' && (
                       <span className="text-yellow-400 ml-2">
                         • Premium until {new Date(user.premium_until).toLocaleDateString()}
                       </span>
                     )}
                   </p>
                 </div>
               </div>

               {renderUserActions(user)}
             </div>
           ))}
         </div>

         {filteredUsers.length === 0 && (
           <div className="text-center py-8 text-gray-400">
             No users found
           </div>
         )}
       </CardContent>
     </Card>
   )}

   <BlockUserDialog />
   <UserDetailsDialog />
 </div>
);
};

export default AdminPanel; 