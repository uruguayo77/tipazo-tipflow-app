import { supabase } from '@/integrations/supabase/client';

export interface SearchUser {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  friendship_status: string;
}

export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'blocked' | 'declined';
  created_at: string;
  updated_at: string;
  friend_info: {
    id: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
    email?: string;
    is_online?: boolean;
    last_seen?: string;
  };
}

export interface FriendRequest {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'blocked' | 'declined';
  created_at: string;
  updated_at: string;
  request_type: 'incoming' | 'outgoing';
  requester_info: {
    id: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
    email?: string;
  };
}

export interface FriendsStats {
  total_friends: number;
  pending_requests: number;
  sent_requests: number;
  blocked_users: number;
}

class UserService {
  private static instance: UserService;

  public static getInstance(): UserService {
    if (!UserService.instance) {
      UserService.instance = new UserService();
    }
    return UserService.instance;
  }

  /**
   * Поиск пользователей по запросу
   */
  async searchUsers(query: string, currentUserId: string, limit: number = 20): Promise<SearchUser[]> {
    if (query.trim().length < 2) {
      return [];
    }

    try {
      const { data, error } = await supabase.rpc('search_users', {
        p_search_term: query,
        p_current_user_id: currentUserId
      });

      if (error) {
        console.error('Error searching users:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  /**
   * Отправка запроса на дружбу
   */
  async sendFriendRequest(userId: string, friendId: string): Promise<boolean> {
    try {
      console.log('Sending friend request:', { userId, friendId });
      
      const { data, error } = await supabase.rpc('send_friend_request', {
        p_sender_id: userId,
        p_receiver_id: friendId
      });

      console.log('Friend request response:', { data, error });

      if (error) {
        console.error('Error sending friend request:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error sending friend request:', error);
      return false;
    }
  }

  /**
   * Принятие запроса на дружбу
   */
  async acceptFriendRequest(requestId: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('accept_friend_request', {
        p_request_id: requestId,
        p_user_id: userId
      });

      if (error) {
        console.error('Error accepting friend request:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error accepting friend request:', error);
      return false;
    }
  }

  /**
   * Отклонение запроса на дружбу
   */
  async declineFriendRequest(requestId: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('decline_friend_request', {
        p_request_id: requestId,
        p_user_id: userId
      });

      if (error) {
        console.error('Error declining friend request:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error declining friend request:', error);
      return false;
    }
  }

  /**
   * Отмена исходящего запроса на дружбу
   */
  async cancelFriendRequest(requestId: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('cancel_friend_request', {
        p_request_id: requestId,
        p_user_id: userId
      });

      if (error) {
        console.error('Error canceling friend request:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error canceling friend request:', error);
      return false;
    }
  }

  /**
   * Удаление из друзей
   */
  async removeFriend(userId: string, friendId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('remove_friend', {
        p_user_id: userId,
        p_friend_id: friendId
      });

      if (error) {
        console.error('Error removing friend:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error removing friend:', error);
      return false;
    }
  }

  /**
   * Блокировка пользователя
   */
  async blockUser(userId: string, blockedUserId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('block_user', {
        p_blocker_id: userId,
        p_blocked_id: blockedUserId
      });

      if (error) {
        console.error('Error blocking user:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error blocking user:', error);
      return false;
    }
  }

  /**
   * Разблокировка пользователя
   */
  async unblockUser(userId: string, blockedUserId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('unblock_user', {
        p_blocker_id: userId,
        p_blocked_id: blockedUserId
      });

      if (error) {
        console.error('Error unblocking user:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error unblocking user:', error);
      return false;
    }
  }

  /**
   * Получение списка друзей
   */
  async getFriends(userId: string, status: string = 'accepted', limit: number = 50, offset: number = 0): Promise<Friend[]> {
    try {
      const { data, error } = await supabase.rpc('get_user_friends', {
        p_user_id: userId,
        p_status: status,
        p_limit: limit,
        p_offset: offset
      });

      if (error) {
        console.error('Error getting friends:', error);
        return [];
      }

      // Transform the data to match the expected interface
      const transformedData = (data || []).map((friend: any) => ({
        id: friend.id,
        user_id: userId,
        friend_id: friend.friend_id,
        status: friend.status,
        created_at: friend.created_at,
        updated_at: friend.created_at,
        friend_info: {
          id: friend.friend_id,
          username: friend.friend_username || '',
          full_name: friend.friend_full_name || '',
          avatar_url: friend.friend_avatar_url || '',
          email: friend.friend_email || '',
          is_online: friend.is_online || false,
          last_seen: friend.last_seen || ''
        }
      }));

      return transformedData;
    } catch (error) {
      console.error('Error getting friends:', error);
      return [];
    }
  }

  /**
   * Получение входящих запросов на дружбу
   */
  async getFriendRequests(userId: string, limit: number = 50, offset: number = 0): Promise<FriendRequest[]> {
    try {
      const { data, error } = await supabase.rpc('get_friend_requests', {
        p_user_id: userId,
        p_limit: limit,
        p_offset: offset
      });

      if (error) {
        console.error('Error getting friend requests:', error);
        return [];
      }

      // Transform the data to match the expected interface
      const transformedData = (data || []).map((request: any) => ({
        id: request.id,
        requester_id: request.requester_id,
        addressee_id: userId,
        status: 'pending' as const,
        created_at: request.created_at,
        updated_at: request.created_at,
        request_type: request.request_type,
        requester_info: {
          id: request.requester_id,
          username: request.requester_username || '',
          full_name: request.requester_full_name || '',
          avatar_url: request.requester_avatar_url || '',
          email: request.requester_email || ''
        }
      }));
      return transformedData;
    } catch (error) {
      console.error('Error getting friend requests:', error);
      return [];
    }
  }

  /**
   * Получение статистики друзей
   */
  async getFriendsStats(userId: string): Promise<FriendsStats> {
    try {
      const { data, error } = await supabase.rpc('get_friends_stats', {
        p_user_id: userId
      });

      if (error) {
        console.error('Error getting friends stats:', error);
        return {
          total_friends: 0,
          pending_requests: 0,
          sent_requests: 0,
          blocked_users: 0
        };
      }

      // Проверяем, что data существует и не пустой
      if (data && data.length > 0) {
        return {
          total_friends: data[0].total_friends || 0,
          pending_requests: data[0].pending_requests || 0,
          sent_requests: data[0].sent_requests || 0,
          blocked_users: data[0].blocked_users || 0
        };
      }

      return {
        total_friends: 0,
        pending_requests: 0,
        sent_requests: 0,
        blocked_users: 0
      };
    } catch (error) {
      console.error('Error getting friends stats:', error);
      return {
        total_friends: 0,
        pending_requests: 0,
        sent_requests: 0,
        blocked_users: 0
      };
    }
  }

  /**
   * Получение рекомендаций друзей
   */
  async getFriendSuggestions(userId: string, limit: number = 10): Promise<SearchUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_friend_suggestions', {
        p_user_id: userId,
        p_limit: limit
      });

      if (error) {
        console.error('Error getting friend suggestions:', error);
        return [];
      }

      // Конвертируем данные в формат SearchUser
      return data?.map((user: any) => ({
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        avatar_url: user.avatar_url,
        email: '',
        is_friend: false,
        friendship_status: 'none',
        mutual_friends_count: user.mutual_friends_count
      })) || [];
    } catch (error) {
      console.error('Error getting friend suggestions:', error);
      return [];
    }
  }

  /**
   * Получение взаимных друзей
   */
  async getMutualFriends(userId: string, otherUserId: string, limit: number = 10): Promise<any[]> {
    try {
      const { data, error } = await supabase.rpc('get_mutual_friends', {
        p_user_id: userId,
        p_other_user_id: otherUserId,
        p_limit: limit
      });

      if (error) {
        console.error('Error getting mutual friends:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error getting mutual friends:', error);
      return [];
    }
  }

  /**
   * Обновление онлайн статуса пользователя
   */
  async updateOnlineStatus(userId: string, isOnline: boolean): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('update_user_online_status', {
        p_user_id: userId,
        p_is_online: isOnline
      });

      if (error) {
        console.error('Error updating online status:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error updating online status:', error);
      return false;
    }
  }

  /**
   * Получение информации о пользователе по ID
   */
  async getUserById(userId: string): Promise<SearchUser | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, email, is_online, last_seen')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error getting user by ID:', error);
        return null;
      }

      return {
        id: data.id,
        username: data.username || data.email,
        full_name: data.full_name,
        avatar_url: data.avatar_url,
        email: data.email,
        is_friend: false,
        friendship_status: 'none',
        mutual_friends_count: 0
      };
    } catch (error) {
      console.error('Error getting user by ID:', error);
      return null;
    }
  }

  /**
   * Проверка доступности username
   */
  async checkUsernameAvailability(username: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('check_username_availability', {
        input_username: username
      });

      if (error) {
        console.error('Error checking username availability:', error);
        return false;
      }

      return data === true;
    } catch (error) {
      console.error('Error checking username availability:', error);
      return false;
    }
  }

  /**
   * Обновление username пользователя
   */
  async updateUsername(userId: string, newUsername: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username: newUsername })
        .eq('id', userId);

      if (error) {
        console.error('Error updating username:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error updating username:', error);
      return false;
    }
  }
}

export default UserService; 