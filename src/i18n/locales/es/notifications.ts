import { TranslationModule } from '../../types';

export const notificationsEs = {
  // Actions
  viewDetails: 'Ver Detalles',
  dismiss: 'Descartar',
  openMap: 'Abrir Mapa',
  
  // Notification Center
  notifications: 'Notificaciones',
  noNotifications: 'No hay notificaciones',
  markAllAsRead: 'Marcar todas como leídas',
  deleteAll: 'Eliminar todas',
  
  // Tabs
  all: 'Todas',
  unread: 'Sin leer',
  archive: 'Archivo',
  
  // Empty states
  empty: {
    all: 'No hay notificaciones aún',
    unread: 'No hay notificaciones sin leer',
    archive: 'No hay notificaciones archivadas'
  },
  
  // Notification Settings
  notificationSettings: 'Configuración de Notificaciones',
  
  // Proximity Notifications Group
  proximityNotifications: 'Seguridad e Incidentes',
  proximityNotificationsDesc: 'Notificaciones sobre incidentes cercanos, alertas de emergencia y actividad',
  incidentNearby: 'Incidentes Cercanos',
  incidentNearbyDesc: 'Alertar cuando se reporten incidentes peligrosos cerca de ti',
  friendNearby: 'Amigos Cercanos', 
  friendNearbyDesc: 'Notificar cuando amigos estén en tu proximidad',
  areaActivity: 'Actividad del Área',
  areaActivityDesc: 'Actualizaciones sobre alta actividad de incidentes en tu área',
  
  // Admin Notifications Group
  adminNotifications: 'Administración',
  adminNotificationsDesc: 'Notificaciones del sistema y administrativas',
  adminAction: 'Acciones de Admin',
  adminActionDesc: 'Notificaciones sobre acciones administrativas y actualizaciones',
  emergencyAlert: 'Alertas de Emergencia',
  emergencyAlertDesc: 'Notificaciones críticas de emergencia y advertencias',
  
  // Social Notifications Group  
  socialNotifications: 'Social y Comunidad',
  socialNotificationsDesc: 'Notificaciones sobre amigos e interacciones de la comunidad',
  friendRequest: 'Solicitudes de Amistad',
  friendRequestDesc: 'Notificaciones cuando alguien te envía una solicitud de amistad',
  messageReceived: 'Mensajes Recibidos',
  messageReceivedDesc: 'Notificaciones cuando recibes un nuevo mensaje',
  
  // Notification Types
  dangerZoneEntry: 'Entrada a Zona Peligrosa',
  friendLocationUpdate: 'Actualización de Ubicación de Amigo', 
  incidentReport: 'Reporte de Incidente',
  systemUpdate: 'Actualización del Sistema',
  emergencyBroadcast: 'Transmisión de Emergencia',
  
  // Push Notification Messages
  incidentNearbyMessage: 'Incidente reportado cerca de tu ubicación. Mantente alerta.',
  friendNearbyMessage: '{friendName} está cerca',
  emergencyMessage: 'Alerta de emergencia en tu área. Revisa la app para más detalles.',
  
  // Status
  delivered: 'Entregada',
  read: 'Leída',
  
  // Time
  justNow: 'Ahora mismo',
  minutesAgo: 'Hace {minutes}m',
  hoursAgo: 'Hace {hours}h',
  daysAgo: 'Hace {days}d',
  
  // Settings Status
  enabled: 'Habilitado',
  disabled: 'Deshabilitado',
  settingsUpdated: 'Configuración Actualizada',
  settingsSaved: 'Configuración de notificaciones guardada exitosamente',
  settingsError: 'Error al actualizar la configuración de notificaciones',
  
  // Danger Zone notifications - UNIFIED SIMPLIFIED MESSAGES
  dangerZone: {
    // Simplified unified titles
    insideTitle: 'Alerta de Zona',
    nearTitle: 'Alerta de Zona', 
    exitTitle: 'Actualización de Seguridad',
    
    // Simplified unified messages with call-to-action
    insideMessage: 'Te encuentras dentro de una zona de riesgo. Abre RADAR para ver más información y tomar decisiones.',
    nearMessage: 'Estás cerca de una zona de riesgo. Abre RADAR para ver más detalles y tomar precauciones.',
    exitMessage: 'Has salido de la zona de riesgo. Mantente seguro y mantén RADAR abierto para monitoreo continuo.',
    
    // Call to action text
    callToAction: 'Abrir RADAR para detalles',
  },

  // UNIFIED NOTIFICATION MESSAGES FOR ALL TYPES
  unified: {
    // Incident notifications
    incidentNearby: {
      title: 'Alerta de Seguridad',
      message: 'Se ha reportado un incidente en tu área. Abre RADAR para mantenerte informado y tomar precauciones.',
      callToAction: 'Abrir RADAR para detalles'
    },
    
    // Friend notifications  
    friendRequest: {
      title: 'Solicitud de Amistad',
      message: 'Alguien quiere conectar contigo en RADAR. Abre la app para aceptar o rechazar.',
      callToAction: 'Abrir RADAR para responder'
    },
    
    friendAccepted: {
      title: 'Amigo Agregado',
      message: 'Tienes un nuevo amigo en RADAR. Abre la app para ver sus actualizaciones.',
      callToAction: 'Abrir RADAR para ver'
    },
    
    // Community notifications
    communityPost: {
      title: 'Actualización de Comunidad',
      message: 'Hay nueva actividad en tu comunidad. Abre RADAR para ver qué está pasando.',
      callToAction: 'Abrir RADAR para ver'
    },
    
    communityComment: {
      title: 'Nuevo Comentario',
      message: 'Alguien comentó en contenido de la comunidad. Abre RADAR para unirte a la conversación.',
      callToAction: 'Abrir RADAR para responder'
    },
    
    // Emergency notifications
    emergency: {
      title: 'Alerta de Emergencia',
      message: 'Los servicios de emergencia están activos en tu área. Abre RADAR para información de seguridad.',
      callToAction: 'Abrir RADAR inmediatamente'
    },
    
    // Traffic notifications
    traffic: {
      title: 'Actualización de Tráfico',
      message: 'Las condiciones del tráfico han cambiado en tu ruta. Abre RADAR para información actual.',
      callToAction: 'Abrir RADAR para rutas'
    },
    
    // Admin notifications
    admin: {
      title: 'Actualización del Sistema',
      message: 'Hay una actualización importante de la administración de RADAR. Abre la app para obtener más información.',
      callToAction: 'Abrir RADAR para info'
    },
    
    // Wanted person notifications
    wantedPerson: {
      title: 'Alerta de Persona',
      message: 'Se ha reportado una persona de interés en tu área. Abre RADAR para información de seguridad.',
      callToAction: 'Abrir RADAR para detalles'
    },
    
    // System notifications
    system: {
      title: 'Actualización de RADAR',
      message: 'Hay una actualización del sistema o aviso de mantenimiento. Abre RADAR para más información.',
      callToAction: 'Abrir RADAR para info'
    }
  }
} as const; 

