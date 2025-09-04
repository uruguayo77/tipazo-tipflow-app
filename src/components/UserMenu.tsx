import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { en as enLocale } from '@/i18n/locales/en';
import { es as esLocale } from '@/i18n/locales/es';
import UserService, { SearchUser, FriendRequest } from '@/services/userService';
import UserProfileCard from './UserProfileCard';
import { 
  X, 
  Search, 
  UserPlus, 
  Users, 
  MessageCircle,
  Shield,
  Trash2,
  Settings,
  User,
  Loader2,
  UserMinus,
  Clock,
  UserCheck,
  UserX,
  Eye
} from 'lucide-react';

interface UserMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const UserMenu: React.FC<UserMenuProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = language === 'en' ? enLocale.friends : esLocale.friends;

  // Отладочные логи
  console.log('UserMenu render:', { isOpen, userId: user?.id });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchUser[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'search' | 'requests'>('search');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isProfileCardOpen, setIsProfileCardOpen] = useState(false);

  const userService = UserService.getInstance();

  // Загрузка рекомендаций друзей при открытии
  useEffect(() => {
    console.log('UserMenu useEffect triggered:', { isOpen, userId: user?.id });
    if (isOpen && user?.id) {
      console.log('Loading friend data...');
      loadFriendSuggestions();
      loadFriendRequests();
    }
  }, [isOpen, user?.id]);

  // Загрузка friend requests при переключении на вкладку
  useEffect(() => {
    if (activeTab === 'requests' && user?.id) {
      loadFriendRequests();
    }
  }, [activeTab, user?.id]);

  // Автоматическое обновление friend requests каждые 30 секунд для синхронизации
  useEffect(() => {
    if (user?.id) {
      loadFriendRequests();
      
      const interval = setInterval(() => {
        loadFriendRequests();
      }, 30000);
      
      return () => clearInterval(interval);
    }
  }, [user?.id]);

  // Поиск пользователей с debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        searchUsers(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, user?.id]);

  const loadFriendSuggestions = async () => {
    if (!user?.id) return;

    try {
      console.log('Loading friend suggestions...');
      const suggestions = await userService.getFriendSuggestions(user.id, 5);
      console.log('Friend suggestions loaded:', suggestions);
      setSuggestions(suggestions);
    } catch (error) {
      console.error('Error loading friend suggestions:', error);
    }
  };

  const loadFriendRequests = async () => {
    if (!user?.id) return;
    
    console.log('Loading friend requests for user:', user.id);
    
    try {
      const requests = await userService.getFriendRequests(user.id);
      console.log('Friend requests loaded:', requests);
      setFriendRequests(requests);
    } catch (error) {
      console.error('Error loading friend requests:', error);
    }
  };

  const searchUsers = async (query: string) => {
    if (!user?.id || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    
    try {
      const results = await userService.searchUsers(query, user.id, 20);
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching users:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendFriendRequest = async (userId: string) => {
    if (!user?.id) return;

    console.log('Sending friend request from:', user.id, 'to:', userId);
    
    try {
      const success = await userService.sendFriendRequest(user.id, userId);
      console.log('Friend request result:', success);
      
      if (success) {
        // Обновляем результаты поиска
        setSearchResults(prev => 
          prev.map(u => 
            u.id === userId 
              ? { ...u, friendship_status: 'request_sent' } 
              : u
          )
        );
        
        // Обновляем рекомендации
        setSuggestions(prev => prev.filter(u => u.id !== userId));
        
        // Обновляем запросы
        loadFriendRequests();
      }
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  const handleAcceptFriendRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.acceptFriendRequest(requestId, user.id);
      if (success) {
        // Находим запрос и обновляем результаты поиска
        const request = friendRequests.find(r => r.id === requestId);
        if (request) {
          setSearchResults(prev => 
            prev.map(u => 
              u.id === request.requester_id 
                ? { ...u, friendship_status: 'friends' } 
                : u
            )
          );
          setSuggestions(prev => prev.filter(u => u.id !== request.requester_id));
        }
         
         // Обновляем запросы
         loadFriendRequests();
       }
     } catch (error) {
       console.error('Error accepting friend request:', error);
     }
   };

  const handleDeclineFriendRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.declineFriendRequest(requestId, user.id);
      if (success) {
        // Находим запрос и обновляем результаты поиска
        const request = friendRequests.find(r => r.id === requestId);
        if (request) {
          setSearchResults(prev => 
            prev.map(u => 
              u.id === request.requester_id 
                ? { ...u, friendship_status: 'none' } 
                : u
            )
          );
          setSuggestions(prev => prev.filter(u => u.id !== request.requester_id));
        }
         
         // Обновляем запросы
         loadFriendRequests();
       }
     } catch (error) {
       console.error('Error declining friend request:', error);
     }
   };

  const handleCancelFriendRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.cancelFriendRequest(requestId, user.id);
      if (success) {
        // Находим запрос и обновляем результаты поиска
        const request = friendRequests.find(r => r.id === requestId);
        if (request) {
          setSearchResults(prev => 
            prev.map(u => 
              u.id === request.addressee_id 
                ? { ...u, friendship_status: 'none' } 
                : u
            )
          );
          setSuggestions(prev => prev.filter(u => u.id !== request.addressee_id));
        }
         
         // Обновляем запросы
         loadFriendRequests();
       }
     } catch (error) {
       console.error('Error canceling friend request:', error);
     }
   };

  const handleRemoveFriend = async (userId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.removeFriend(user.id, userId);
      if (success) {
        // Обновляем результаты поиска
        setSearchResults(prev => 
          prev.map(u => 
            u.id === userId 
              ? { ...u, friendship_status: 'none' } 
              : u
          )
        );
      }
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  const handleBlockUser = async (userId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.blockUser(user.id, userId);
      if (success) {
        // Убираем пользователя из результатов поиска
        setSearchResults(prev => prev.filter(u => u.id !== userId));
        setSuggestions(prev => prev.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error blocking user:', error);
    }
  };

  const handleSendMessage = async (userId: string) => {
    // TODO: Implement send message logic
    console.log('Send message to:', userId);
    // Здесь можно будет добавить логику отправки сообщения
    // Например, открыть чат или создать новое сообщение
  };

  const handleViewProfile = (userId: string) => {
    setSelectedUserId(userId);
    setIsProfileCardOpen(true);
  };

  const getUserActionButton = (user: SearchUser) => {
    if (user.friendship_status === 'friends') {
      return (
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => handleRemoveFriend(user.id)}
          className="text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          <UserMinus className="h-4 w-4 mr-1" />
          {t.removeFriend}
        </Button>
      );
    }

    if (user.friendship_status === 'request_sent') {
      return (
        <Button 
          variant="outline" 
          size="sm"
          disabled
          className="text-gray-500"
        >
          <Clock className="h-4 w-4 mr-1" />
          {t.requestSent}
        </Button>
      );
    }

    if (user.friendship_status === 'request_received') {
      return (
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleAcceptFriendRequest(user.id)}
            className="text-green-600 hover:text-green-700 hover:bg-green-50"
          >
            <UserCheck className="h-4 w-4 mr-1" />
            {t.accept}
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleDeclineFriendRequest(user.id)}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <UserX className="h-4 w-4 mr-1" />
            {t.decline}
          </Button>
        </div>
      );
    }

    if (user.friendship_status === 'blocked') {
      return (
        <Button 
          variant="outline" 
          size="sm"
          disabled
          className="text-gray-500"
        >
          <Shield className="h-4 w-4 mr-1" />
          {t.blocked}
        </Button>
      );
    }

    // Default: none
    return (
      <Button 
        variant="outline" 
        size="sm"
        onClick={() => handleSendFriendRequest(user.id)}
        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
      >
        <UserPlus className="h-4 w-4 mr-1" />
        {t.addFriend}
      </Button>
    );
  };

  // Проверяем, что пользователь авторизован
  if (!user) {
    console.log('UserMenu: No user, not rendering');
    return null;
  }

  return (
    <>
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40"
            onClick={(e) => {
              console.log('Overlay clicked, closing menu');
              // Небольшая задержка, чтобы избежать случайного закрытия
              setTimeout(() => {
                onClose();
              }, 100);
            }}
          />
          
          {/* Menu Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed top-1 right-1 bg-card/95 backdrop-blur-xl border border-border/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col w-[320px] h-[600px] z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border/30 flex-shrink-0">
              <h3 className="text-lg font-semibold text-white">{t.title}</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="h-4 w-4 text-white/70" />
              </Button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border/30">
              <Button
                variant={activeTab === 'search' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('search')}
                className="flex-1 rounded-none border-none"
              >
                <Search className="h-4 w-4 mr-2" />
                {t.search}
              </Button>
              <Button
                variant={activeTab === 'requests' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('requests')}
                className="flex-1 rounded-none border-none relative"
              >
                <Users className="h-4 w-4 mr-2" />
                {t.requests}
                {friendRequests.length > 0 && (
                  <Badge className="absolute top-1 right-1 h-4 w-4 p-0 flex items-center justify-center text-xs">
                    {friendRequests.length}
                  </Badge>
                )}
              </Button>
            </div>

            {/* Search Section */}
            {activeTab === 'search' && (
              <div className="p-4 border-b border-border/30 flex-shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder={t.searchUsers}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4 animate-spin" />
                  )}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="p-4 border-b border-border/30 flex-shrink-0">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigate('/friends');
                    onClose();
                  }}
                  className="flex items-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  {t.allFriends}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigate('/profile');
                    onClose();
                  }}
                  className="flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden min-h-0">
              <ScrollArea className="h-full px-4">
                {activeTab === 'search' ? (
                  <>
                    {isSearching ? (
                      <div className="flex items-center justify-center h-32 text-muted-foreground">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    ) : searchQuery.trim().length >= 2 ? (
                      searchResults.length === 0 ? (
                        <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                          {t.noSearchResults}
                        </div>
                      ) : (
                        <div className="space-y-3 py-4">
                          {searchResults.map((user) => (
                            <div
                              key={user.id}
                              className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <Avatar 
                                  className="w-10 h-10 cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
                                  onClick={() => handleViewProfile(user.id)}
                                >
                                  <AvatarImage src={user.avatar_url} />
                                  <AvatarFallback>
                                    {user.username?.charAt(0).toUpperCase() || 'U'}
                                  </AvatarFallback>
                                </Avatar>
                                
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h3 
                                      className="font-medium text-sm cursor-pointer hover:text-blue-400 transition-colors"
                                      onClick={() => handleViewProfile(user.id)}
                                    >
                                      {user.full_name || user.username}
                                    </h3>
                                  </div>
                                  <p 
                                    className="text-xs text-muted-foreground cursor-pointer hover:text-blue-400 transition-colors"
                                    onClick={() => handleViewProfile(user.id)}
                                  >
                                    @{user.username}
                                  </p>
                                  {(user as any).mutual_friends_count > 0 && (
                                    <p className="text-xs text-muted-foreground">
                                      {t.mutualFriends((user as any).mutual_friends_count)}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex-shrink-0">
                                {user.friendship_status === 'friends' ? (
                                  <div className="flex gap-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleSendMessage(user.id)}
                                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    >
                                      <MessageCircle className="h-4 w-4 mr-1" />
                                      {t.sendMessage}
                                    </Button>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleViewProfile(user.id)}
                                      className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                                    >
                                      <Eye className="h-4 w-4 mr-1" />
                                      {t.viewProfile}
                                    </Button>
                                  </div>
                                ) : (
                                  getUserActionButton(user)
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    ) : (
                      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                        Search for friends by username
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-4">
                    {friendRequests.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-sm">
                        <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No friend requests</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {friendRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors"
                          >
                            <div className="flex items-center gap-3 flex-1 overflow-hidden">
                              <Avatar 
                                className="w-9 h-9 cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all flex-shrink-0"
                                onClick={() => handleViewProfile(request.requester_id)}
                              >
                                <AvatarImage src={request.requester_info?.avatar_url} />
                                <AvatarFallback>
                                  {(request.requester_info?.full_name?.charAt(0) || request.requester_info?.username?.charAt(0))?.toUpperCase() || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              
                              <div className="flex-1 min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <h3 
                                    className="font-medium text-sm cursor-pointer hover:text-blue-400 transition-colors truncate"
                                    onClick={() => handleViewProfile(request.requester_id)}
                                    style={{ maxWidth: '120px' }}
                                  >
                                    {request.requester_info?.full_name || request.requester_info?.username || 'Unknown User'}
                                  </h3>
                                  <Badge 
                                    variant="outline" 
                                    className={`text-[10px] px-1.5 py-0 flex-shrink-0 ${
                                      request.request_type === 'incoming' 
                                        ? 'text-blue-600 border-blue-200' 
                                        : 'text-orange-600 border-orange-200'
                                    }`}
                                  >
                                    {request.request_type === 'incoming' ? 'Incoming' : 'Sent'}
                                  </Badge>
                                </div>
                                <p 
                                  className="text-[11px] text-muted-foreground cursor-pointer hover:text-blue-400 transition-colors truncate"
                                  onClick={() => handleViewProfile(request.requester_id)}
                                >
                                  @{request.requester_info?.username || 'unknown'}
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-1.5 flex-shrink-0 ml-1">
                              {request.request_type === 'incoming' ? (
                                <>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleAcceptFriendRequest(request.id)}
                                    className="text-green-600 hover:text-green-700 hover:bg-green-50 text-xs px-2 py-1 h-7"
                                  >
                                    <UserCheck className="h-3 w-3 mr-0.5" />
                                    {t.accept}
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleDeclineFriendRequest(request.id)}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs px-2 py-1 h-7"
                                  >
                                    <UserX className="h-3 w-3 mr-0.5" />
                                    {t.decline}
                                  </Button>
                                </>
                              ) : (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleCancelFriendRequest(request.id)}
                                  className="text-gray-600 hover:text-gray-700 hover:bg-gray-50 text-xs px-2 py-1 h-7"
                                >
                                  <X className="h-3 w-3 mr-0.5" />
                                  {t.cancel}
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    
    {/* User Profile Card */}
    {selectedUserId && (
      <UserProfileCard
        userId={selectedUserId}
        isOpen={isProfileCardOpen}
        onClose={() => {
          setIsProfileCardOpen(false);
          setSelectedUserId(null);
        }}
      />
    )}
    </>
  );
};

export default UserMenu; 