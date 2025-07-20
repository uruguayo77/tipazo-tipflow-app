import { TranslationModule } from '../../types';

export const notificationsEs = {
  // Header
  title: "Notificaciones",
  markAllAsRead: "Marcar todo como leГ­do",
  
  // Tabs
  all: "Todo",
  unread: "No leГ­das",
  archive: "Archivo",
  
  // Footer
  settings: "ConfiguraciГіn",
  archiveAll: "Archivar todo",
  
  // Time formatting
  time: {
    now: "ahora",
    minutesAgo: (minutes: number) => `hace ${minutes}min`,
    hoursAgo: (hours: number) => `hace ${hours}h`,
    yesterday: "Ayer",
    daysAgo: (days: number) => `hace ${days}d`,
    weeksAgo: (weeks: number) => `hace ${weeks}sem`,
    monthsAgo: (months: number) => `hace ${months}m`,
  },
  
  // Notification messages
  messages: {
    comment: (actorName: string, metadata?: any) => 
      `${actorName} comentГі en tu ${metadata?.source_type === 'social' ? 'publicaciГіn' : metadata?.source_type === 'observation' ? 'observaciГіn' : 'incidente'}`,
    like: (actorName: string, metadata?: any) => 
      `A ${actorName} le gustГ­ tu ${metadata?.source_type === 'social' ? 'publicaciГіn' : metadata?.source_type === 'observation' ? 'observaciГіn' : 'incidente'}`,
    confirm: (actorName: string) => 
      `${actorName} confirmГ­ tu observaciГіn`,
    reject: (actorName: string) => 
      `${actorName} rechazГ­ tu observaciГіn`,
    follow: (actorName: string) => 
      `${actorName} comenzГі a seguirte`,
    mention: (actorName: string, metadata?: any) => 
      `${actorName} te mencionГ­ en una ${metadata?.source_type === 'social' ? 'publicaciГіn' : metadata?.source_type === 'observation' ? 'observaciГіn' : 'incidente'}`,
    file_upload: (actorName: string, metadata?: any) => 
      `${actorName} subiГі ${metadata?.file_name || 'un archivo'}`,
  },
  
  // Empty states
  empty: {
    all: "No hay notificaciones aГєn",
    unread: "No hay notificaciones sin leer",
    archive: "No hay notificaciones archivadas",
  },

  // Settings
  'settings.permission': 'Permitir notificaciones',

  // HeroUI Alert notification types
  'zone_entry.title': 'рџљЁ Alerta de Zona Peligrosa',
  'zone_entry.message': 'Has ingresado a una zona de alto riesgo. Mantente alerta y sigue las recomendaciones de seguridad.',
  'zone_entry.action': 'Consejos de Seguridad',

  'time_risk.title': 'вљ пёЏ Advertencia por Horario',
  'time_risk.message': 'La hora actual aumenta los riesgos de seguridad en esta ГЎrea. Se recomienda precauciГіn adicional.',
  'time_risk.action': 'Mostrar Alternativas',

  'incident_nearby.title': 'рџ”” Incidente Cercano',
  'incident_nearby.message': 'Se ha registrado un incidente de seguridad en tu proximidad.',
  'incident_nearby.action': 'Saber MГЎs',

  'weather_risk.title': 'рџЊ§пёЏ Riesgo ClimГЎtico',
  'weather_risk.message': 'Las condiciones climГЎticas actuales pueden afectar la seguridad en esta ГЎrea.',
  'weather_risk.action': 'PronГіstico del Tiempo',

  'crowd_density.title': 'рџ‘Ґ Multitud Detectada',
  'crowd_density.message': 'Se detectГі alta densidad de multitud. Considera rutas alternativas.',
  'crowd_density.action': 'Encontrar Ruta',

  'ai_prediction.title': 'рџ§  PredicciГіn de Seguridad IA',
  'ai_prediction.message': 'Nuestro sistema de IA predice mayor riesgo basado en patrones actuales.',
  'ai_prediction.action': 'Saber MГЎs',

  'traffic_alert.title': 'рџљ— InformaciГіn de TrГЎfico',
  'traffic_alert.message': 'InformaciГіn actualizada de condiciones de trГЎfico para tu ruta.',
  'traffic_alert.action': 'Ver Ruta',

  'success.title': 'вњ… Г‰xito',
  'success.message': 'AcciГіn completada exitosamente.',
  'success.action': 'Continuar',

  'error.title': 'вќЊ Error',
  'error.message': 'OcurriГі un error. Por favor intenta de nuevo.',
  'error.action': 'Reintentar',

  'info.title': 'в„№пёЏ InformaciГіn',
  'info.message': 'Nueva informaciГіn estГЎ disponible.',
  'info.action': 'Ver',

  'warning.title': 'вљ пёЏ Advertencia',
  'warning.message': 'Por favor presta atenciГіn a esta notificaciГіn importante.',
  'warning.action': 'Entendido',

  'default.title': 'рџ”” NotificaciГіn',
  'default.message': 'Tienes una nueva notificaciГіn.',
  'default.action': 'Ver',
  
  // Danger Zone notifications
  'dangerZone.entryTitle.level5': 'рџљЁ DENTRO: Zona de Riesgo Extremadamente Alto',
  'dangerZone.entryTitle.level4': 'рџљЁ DENTRO: Zona de Alto Riesgo',
  'dangerZone.entryTitle.level3': 'рџљЁ DENTRO: Zona de Riesgo Elevado',
  'dangerZone.entryTitle.level2': 'рџљЁ DENTRO: Zona de Riesgo Moderado',
  'dangerZone.entryTitle.level1': 'рџљЁ DENTRO: Zona de PrecauciГіn',
  
  'dangerZone.entryMessage': 'EstГЎs en una zona de alto riesgo "{zoneName}"',
  
  'dangerZone.proximityTitle.level5': 'вљ пёЏ ACERCГЃNDOSE: Zona de Riesgo Extremadamente Alto',
  'dangerZone.proximityTitle.level4': 'вљ пёЏ ACERCГЃNDOSE: Zona de Alto Riesgo',
  'dangerZone.proximityTitle.level3': 'вљ пёЏ ACERCГЃNDOSE: Zona de Riesgo Elevado',
  'dangerZone.proximityTitle.level2': 'вљ пёЏ ACERCГЃNDOSE: Zona de Riesgo Moderado',
  'dangerZone.proximityTitle.level1': 'вљ пёЏ ACERCГЃNDOSE: Zona de PrecauciГіn',
  
  'dangerZone.proximityMessage': 'Te estГЎs acercando a una zona de alto riesgo "{zoneName}" ({distance}m)',
  
  'dangerZone.predictiveTitle': 'рџ”® ADVERTENCIA: MoviГ©ndose hacia zona peligrosa',
  'dangerZone.predictiveMessage': 'Basado en tu direcciГіn actual, te estГЎs acercando al ГЎrea "{zoneName}" (riesgo: {riskLevel}/5). Considera cambiar tu ruta.',
  
  'dangerZone.nearBy': 'Cerca de {zoneName}',
  'dangerZone.directionTo': 'DirecciГіn hacia {zoneName}',
  
  // Suggested actions - flattened for TranslationModule compatibility
  'dangerZone.actions.basic.0': 'Mantente alerta',
  'dangerZone.actions.basic.1': 'No muestres objetos de valor',
  'dangerZone.actions.basic.2': 'Evita usar el telГ©fono en la calle',
  
  'dangerZone.actions.highRisk.inside.0': 'ABANDONA esta ГЎrea INMEDIATAMENTE',
  'dangerZone.actions.highRisk.inside.1': 'DirГ­gete a lugares con gente',
  'dangerZone.actions.highRisk.inside.2': 'Llama un taxi si es posible',
  'dangerZone.actions.highRisk.inside.3': 'Notifica a tu familia tu ubicaciГіn',
  
  'dangerZone.actions.highRisk.approaching.0': 'Evita ingresar a esta ГЎrea',
  'dangerZone.actions.highRisk.approaching.1': 'Elige una ruta alternativa',
  'dangerZone.actions.highRisk.approaching.2': 'Si debes pasar - hazlo rГЎpidamente',
  
  'dangerZone.actions.moderate.0': 'Ten especial cuidado',
  'dangerZone.actions.moderate.1': 'Prefiere calles con gente',
  'dangerZone.actions.moderate.2': 'No te demores en esta ГЎrea',
  
  'dangerZone.actions.predictive.0': 'Cambia tu ruta',
  'dangerZone.actions.predictive.1': 'Elige un camino alternativo',
  'dangerZone.actions.predictive.2': 'Considera usar transporte pГєblico',
  'dangerZone.actions.predictive.3': 'Notifica a tu familia tu ruta',
  
  'dangerZone.actions.timeSpecific.night.0': 'Evita caminar solo por la noche',
  'dangerZone.actions.timeSpecific.night.1': 'Usa calles bien iluminadas',
  'dangerZone.actions.timeSpecific.night.2': 'Trata de mantenerte en grupos',
  
  'dangerZone.actions.timeSpecific.evening.0': 'SГ© especialmente vigilante',
  'dangerZone.actions.timeSpecific.evening.1': 'Evita ГЎreas aisladas',
  'dangerZone.actions.timeSpecific.evening.2': 'Ten contactos de emergencia a mano',
  
  // NEW: Unified danger zone notifications with call-to-action
  'dangerZone.unified.nearTitle': 'Zone Alert',
  'dangerZone.unified.nearMessage': 'Estás cerca de una zona de riesgo. Abre RADAR para ver más detalles y tomar precauciones.',
  
  'dangerZone.unified.insideTitle': 'Zone Alert',
  'dangerZone.unified.insideMessage': 'Te encuentras dentro de una zona de riesgo. Abre RADAR para ver más información y tomar decisiones.',
} as const; 

