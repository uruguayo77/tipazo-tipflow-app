export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  
  // Информация о друге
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

export type FriendshipStatus = 
  | 'pending'     // Запрос отправлен, ожидает подтверждения
  | 'accepted'    // Дружба подтверждена
  | 'blocked'     // Пользователь заблокирован
  | 'declined';   // Запрос отклонен

export interface FriendRequest {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  message?: string;
  created_at: string;
  updated_at: string;
  
  // Информация о запросившем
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
  mutual_friends: number;
}

export interface FriendsFilter {
  status?: FriendshipStatus;
  search?: string;
  online_only?: boolean;
}

export interface FriendAction {
  type: 'accept' | 'decline' | 'block' | 'unblock' | 'remove';
  friend_id: string;
  user_id: string;
}

export interface FriendsContextValue {
  friends: Friend[];
  friendRequests: FriendRequest[];
  stats: FriendsStats;
  filter: FriendsFilter;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchFriends: () => Promise<void>;
  fetchFriendRequests: () => Promise<void>;
  sendFriendRequest: (userId: string, message?: string) => Promise<void>;
  acceptFriendRequest: (requestId: string) => Promise<void>;
  declineFriendRequest: (requestId: string) => Promise<void>;
  removeFriend: (friendId: string) => Promise<void>;
  blockUser: (userId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  setFilter: (filter: FriendsFilter) => void;
  searchUsers: (query: string) => Promise<any[]>;
}

export interface UserSearchResult {
  id: string;
  username: string;
  full_name?: string;
  avatar_url?: string;
  email?: string;
  is_friend?: boolean;
  friendship_status?: FriendshipStatus;
  mutual_friends_count?: number;
}

export interface FriendshipNotification {
  id: string;
  type: 'friend_request' | 'friend_accepted' | 'friend_declined';
  from_user: {
    id: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
  };
  message?: string;
  created_at: string;
  is_read: boolean;
} 