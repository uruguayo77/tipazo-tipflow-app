export const friendsEn = {
  // Header
  title: "Friends",
  addFriend: "Add Friend",
  search: "Search",
  
  // Tabs
  allFriends: "All Friends",
  requests: "Requests",
  suggestions: "Suggestions",
  blocked: "Blocked",
  
  // Stats
  friendsCount: (count: number) => `${count} friends`,
  mutualFriends: (count: number) => `${count} mutual friends`,
  
  // Status
  online: "Online",
  offline: "Offline",
  lastSeen: (time: string) => `Last seen ${time}`,
  
  // Actions
  accept: "Accept",
  decline: "Decline",
  cancel: "Cancel",
  remove: "Remove",
  removeFriend: "Remove Friend",
  block: "Block",
  unblock: "Unblock",
  sendRequest: "Send Request",
  requestSent: "Request Sent",
  cancelRequest: "Cancel Request",
  viewProfile: "View Profile",
  
  // Search & User Menu
  searchUsers: "Search users...",
  searchPlaceholder: "Search by username or name...",
  noSearchResults: "No users found",
  userMenu: "User Menu",
  sendMessage: "Send Message",
  
  // Friend Request
  friendRequest: "Friend Request",
  requestReceived: "Request Received",
  addFriendMessage: "Add a message (optional)",
  sendFriendRequest: "Send Friend Request",
  
  // Messages
  friendRequestSent: "Friend request sent",
  friendRequestAccepted: "Friend request accepted",
  friendRequestDeclined: "Friend request declined",
  friendRequestCanceled: "Friend request canceled",
  friendRemoved: "Friend removed",
  userBlocked: "User blocked",
  userUnblocked: "User unblocked",
  
  // Empty states
  noFriends: "No friends yet",
  noRequests: "No friend requests",
  noSuggestions: "No suggestions",
  noBlocked: "No blocked users",
  
  // Notifications
  notifications: {
    friendRequest: (name: string) => `${name} sent you a friend request`,
    friendAccepted: (name: string) => `${name} accepted your friend request`,
    friendDeclined: (name: string) => `${name} declined your friend request`,
  },
  
  // Errors
  errors: {
    loadFailed: "Failed to load friends",
    requestFailed: "Failed to send friend request",
    actionFailed: "Action failed. Please try again.",
    userNotFound: "User not found",
    alreadyFriends: "Already friends with this user",
    cannotAddSelf: "Cannot add yourself as a friend",
  },
  
  // Confirmation
  confirmations: {
    removeFriend: "Are you sure you want to remove this friend?",
    blockUser: "Are you sure you want to block this user?",
    unblockUser: "Are you sure you want to unblock this user?",
  },
}; 