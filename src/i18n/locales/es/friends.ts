export const friendsEs = {
  // Header
  title: "Amigos",
  addFriend: "Agregar Amigo",
  search: "Buscar",
  
  // Tabs
  allFriends: "Amigos",
  requests: "Solicitudes",
  suggestions: "Sugerencias",
  blocked: "Bloqueados",
  
  // Stats
  friendsCount: (count: number) => `${count} amigos`,
  mutualFriends: (count: number) => `${count} amigos en común`,
  
  // Status
  online: "En línea",
  offline: "Desconectado",
  lastSeen: (time: string) => `Visto por última vez ${time}`,
  
  // Actions
  accept: "Aceptar",
  decline: "Rechazar",
  cancel: "Cancelar",
  remove: "Eliminar",
  removeFriend: "Eliminar Amigo",
  block: "Bloquear",
  unblock: "Desbloquear",
  sendRequest: "Enviar Solicitud",
  requestSent: "Solicitud Enviada",
  cancelRequest: "Cancelar Solicitud",
  viewProfile: "Ver Perfil",
  
  // Search & User Menu
  searchUsers: "Buscar usuarios...",
  searchPlaceholder: "Buscar por nombre de usuario o nombre...",
  noSearchResults: "No se encontraron usuarios",
  userMenu: "Menú de Usuario",
  sendMessage: "Enviar Mensaje",
  
  // Friend Request
  friendRequest: "Solicitud de Amistad",
  requestReceived: "Solicitud Recibida",
  addFriendMessage: "Agregar un mensaje (opcional)",
  sendFriendRequest: "Enviar Solicitud de Amistad",
  
  // Messages
  friendRequestSent: "Solicitud de amistad enviada",
  friendRequestAccepted: "Solicitud de amistad aceptada",
  friendRequestDeclined: "Solicitud de amistad rechazada",
  friendRequestCanceled: "Solicitud de amistad cancelada",
  friendRemoved: "Amigo eliminado",
  userBlocked: "Usuario bloqueado",
  userUnblocked: "Usuario desbloqueado",
  
  // Empty states
  noFriends: "Aún no tienes amigos",
  noRequests: "No hay solicitudes de amistad",
  noSuggestions: "No hay sugerencias",
  noBlocked: "No hay usuarios bloqueados",
  
  // Notifications
  notifications: {
    friendRequest: (name: string) => `${name} te envió una solicitud de amistad`,
    friendAccepted: (name: string) => `${name} aceptó tu solicitud de amistad`,
    friendDeclined: (name: string) => `${name} rechazó tu solicitud de amistad`,
  },
  
  // Errors
  errors: {
    loadFailed: "Error al cargar amigos",
    requestFailed: "Error al enviar solicitud de amistad",
    actionFailed: "Acción fallida. Inténtalo de nuevo.",
    userNotFound: "Usuario no encontrado",
    alreadyFriends: "Ya eres amigo de este usuario",
    cannotAddSelf: "No puedes agregarte a ti mismo como amigo",
  },
  
  // Confirmation
  confirmations: {
    removeFriend: "¿Estás seguro de que quieres eliminar a este amigo?",
    blockUser: "¿Estás seguro de que quieres bloquear a este usuario?",
    unblockUser: "¿Estás seguro de que quieres desbloquear a este usuario?",
  },
}; 