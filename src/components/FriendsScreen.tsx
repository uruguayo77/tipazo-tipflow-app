import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { en as enLocale } from '@/i18n/locales/en';
import { es as esLocale } from '@/i18n/locales/es';
import { Friend, FriendRequest, FriendsStats, FriendsFilter } from '@/types/friends';
import UserService from '@/services/userService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ArrowLeft, 
  Search, 
  UserPlus, 
  Users, 
  MessageCircle, 
  MoreVertical,
  Check,
  X,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Clock,
  Star,
  UserMinus
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const FriendsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = language === 'en' ? enLocale.friends : esLocale.friends;
  
  // State
  const [filter, setFilter] = useState<FriendsFilter>({});
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [stats, setStats] = useState<FriendsStats>({ 
    total_friends: 0, 
    pending_requests: 0, 
    sent_requests: 0, 
    blocked_users: 0 
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const userService = UserService.getInstance();
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'suggestions' | 'blocked'>('friends');

  // Initialize data
  useEffect(() => {
    if (user?.id) {
      loadAllData();
    }
  }, [user?.id]);

  const loadAllData = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      // Загружаем все данные параллельно
      const [friendsData, requestsData, statsData] = await Promise.all([
        userService.getFriends(user.id),
        userService.getFriendRequests(user.id),
        userService.getFriendsStats(user.id)
      ]);

      setFriends(friendsData);
      setFriendRequests(requestsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading friends data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Format time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  // Handle friend actions
  const handleAcceptRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.acceptFriendRequest(requestId, user.id);
      if (success) {
        // Обновляем данные
        loadAllData();
      }
    } catch (error) {
      console.error('Error accepting friend request:', error);
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.declineFriendRequest(requestId, user.id);
      if (success) {
        // Обновляем данные
        loadAllData();
      }
    } catch (error) {
      console.error('Error declining friend request:', error);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.cancelFriendRequest(requestId, user.id);
      if (success) {
        // Обновляем данные
        loadAllData();
      }
    } catch (error) {
      console.error('Error canceling friend request:', error);
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!user?.id) return;

    try {
      const success = await userService.removeFriend(user.id, friendId);
      if (success) {
        // Обновляем данные
        loadAllData();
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
        // Обновляем данные
        loadAllData();
      }
    } catch (error) {
      console.error('Error blocking user:', error);
    }
  };

  const handleSendMessage = (userId: string) => {
    // TODO: Реализовать отправку сообщения
    console.log('Send message to:', userId);
  };

  const handleViewProfile = (userId: string) => {
    navigate(`/profile?user=${userId}`);
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <h1 className="text-xl font-semibold">{t.title}</h1>
          <Badge variant="secondary" className="text-sm">
            {friends.length}
          </Badge>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 border-b">
        <div className="relative">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
            <g clipPath="url(#clip0_3111_32645)">
              <path d="M15.02 3.01001C14.18 2.37001 13.14 2 12 2C9.24 2 7 4.24 7 7C7 9.76 9.24 12 12 12C14.76 12 17 9.76 17 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3.40997 22C3.40997 18.13 7.26 15 12 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M18.2 21.4C19.9673 21.4 21.4 19.9673 21.4 18.2C21.4 16.4327 19.9673 15 18.2 15C16.4327 15 15 16.4327 15 18.2C15 19.9673 16.4327 21.4 18.2 21.4Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 22L21 21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <defs>
              <clipPath id="clip0_3111_32645">
                <rect width="24" height="24" fill="white"/>
              </clipPath>
            </defs>
          </svg>
          <Input
            placeholder={t.search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
        <div className="mt-4 tabs-container">
          <TabsList className="flex w-full overflow-x-auto scrollbar-hide gap-1">
            <TabsTrigger value="friends" className="tab-trigger">
              <Users className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{t.allFriends}</span>
              <Badge variant="secondary" className="text-xs flex-shrink-0 ml-auto badge">
                {friends.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="requests" className="tab-trigger">
              <Clock className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{t.requests}</span>
              <Badge variant="secondary" className="text-xs flex-shrink-0 ml-auto badge">
                {friendRequests.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="suggestions" className="tab-trigger">
              <Star className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{t.suggestions}</span>
            </TabsTrigger>
            <TabsTrigger value="blocked" className="tab-trigger">
              <Shield className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{t.blocked}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Friends Tab */}
        <TabsContent value="friends" className="flex-1 px-4">
          <ScrollArea className="h-full">
            {friends.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <div className="text-center">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">{t.noFriends}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {friends.map((friend) => (
                  <Card key={friend.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={friend.friend_info.avatar_url} />
                            <AvatarFallback>
                              {friend.friend_info.username?.charAt(0).toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          {friend.friend_info.is_online && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
                          )}
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">
                              {friend.friend_info.full_name || friend.friend_info.username}
                            </h3>
                            {friend.friend_info.is_online ? (
                              <Badge variant="outline" className="text-xs text-green-600">
                                {t.online}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {t.lastSeen(formatTime(friend.friend_info.last_seen || ''))}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            @{friend.friend_info.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSendMessage(friend.friend_id)}
                          className="flex items-center gap-1"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {t.sendMessage}
                        </Button>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleViewProfile(friend.friend_id)}>
                              {t.viewProfile}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleRemoveFriend(friend.friend_id)}>
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" className="mr-2">
                                <g clipPath="url(#clip0_3111_32644)">
                                  <path d="M15.02 3.01001C14.18 2.37001 13.14 2 12 2C9.24 2 7 4.24 7 7C7 9.76 9.24 12 12 12C14.76 12 17 9.76 17 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                  <path d="M3.40997 22C3.40997 18.13 7.26 15 12 15C12.96 15 13.89 15.13 14.76 15.37" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                  <path d="M22 18C22 18.32 21.96 18.63 21.88 18.93C21.79 19.33 21.63 19.72 21.42 20.06C20.73 21.22 19.46 22 18 22C16.97 22 16.04 21.61 15.34 20.97C15.04 20.71 14.78 20.4 14.58 20.06C14.21 19.46 14 18.75 14 18C14 16.92 14.43 15.93 15.13 15.21C15.86 14.46 16.88 14 18 14C19.18 14 20.25 14.51 20.97 15.33C21.61 16.04 22 16.98 22 18Z" stroke="currentColor" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                                  <path d="M19.49 17.9805H16.51" stroke="currentColor" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                                </g>
                                <defs>
                                  <clipPath id="clip0_3111_32644">
                                    <rect width="24" height="24" fill="white"/>
                                  </clipPath>
                                </defs>
                              </svg>
                              {t.remove}
                            </DropdownMenuItem>
                                                      <DropdownMenuItem onClick={() => handleBlockUser(friend.friend_id)}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="mr-2">
                              <g clipPath="url(#clip0_3111_32723)">
                                <path d="M11.9999 14C6.98991 14 2.90991 17.36 2.90991 21.5C2.90991 21.78 3.12991 22 3.40991 22H20.5899C20.8699 22 21.0899 21.78 21.0899 21.5C21.0899 17.36 17.0099 14 11.9999 14Z" fill="currentColor" />
                                <path d="M15.71 3.66C14.81 2.64 13.47 2 12 2C10.6 2 9.32 2.57 8.41 3.51C7.54 4.41 7 5.65 7 7C7 7.94 7.26 8.82 7.73 9.57C7.98 10 8.3 10.39 8.68 10.71C9.55 11.51 10.71 12 12 12C13.83 12 15.41 11.02 16.28 9.57C16.54 9.14 16.74 8.66 16.85 8.16C16.95 7.79 17 7.4 17 7C17 5.72 16.51 4.55 15.71 3.66ZM13.87 7.92H10.13C9.61 7.92 9.19 7.5 9.19 6.98C9.19 6.46 9.61 6.04 10.13 6.04H13.87C14.39 6.04 14.81 6.46 14.81 6.98C14.81 7.5 14.39 7.92 13.87 7.92Z" fill="currentColor" />
                              </g>
                              <defs>
                                <clipPath id="clip0_3111_32723">
                                  <rect width="24" height="24" fill="white"/>
                                </clipPath>
                              </defs>
                            </svg>
                            {t.block}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        {/* Requests Tab */}
        <TabsContent value="requests" className="flex-1 px-4">
          <ScrollArea className="h-full">
            {friendRequests.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <div className="text-center">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">{t.noRequests}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {friendRequests.map((request) => (
                    <Card key={request.id} className="p-4">
                      <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={request.requester_info?.avatar_url} />
                          <AvatarFallback>
                            {(request.requester_info?.full_name?.charAt(0) || request.requester_info?.username?.charAt(0))?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1">
                          <h3 className="font-medium">
                            {request.requester_info?.full_name || request.requester_info?.username || 'Unknown User'}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            @{request.requester_info?.username || 'unknown'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatTime(request.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {request.request_type === 'incoming' ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAcceptRequest(request.id)}
                              className="flex items-center gap-1 text-green-600 hover:text-green-700"
                            >
                              <Check className="w-4 h-4" />
                              {t.accept}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeclineRequest(request.id)}
                              className="flex items-center gap-1 text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4" />
                              {t.decline}
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancelRequest(request.id)}
                            className="flex items-center gap-1 text-gray-600 hover:text-gray-700"
                          >
                            <X className="w-4 h-4" />
                            {t.cancel}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        {/* Suggestions Tab */}
        <TabsContent value="suggestions" className="flex-1 px-4">
          <ScrollArea className="h-full">
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              <div className="text-center">
                <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm">{t.noSuggestions}</p>
              </div>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Blocked Tab */}
        <TabsContent value="blocked" className="flex-1 px-4">
          <ScrollArea className="h-full">
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              <div className="text-center">
                                  <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">{t.noBlocked}</p>
              </div>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FriendsScreen; 