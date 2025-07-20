import { TranslationModule } from '../../types';

export const notificationsEn = {
  // Header
  title: "Notifications",
  markAllAsRead: "Mark all as read",
  
  // Tabs
  all: "All",
  unread: "Unread",
  archive: "Archive",
  
  // Footer
  settings: "Settings",
  archiveAll: "Archive All",
  
  // Time formatting
  time: {
    now: "now",
    minutesAgo: (minutes: number) => `${minutes}m ago`,
    hoursAgo: (hours: number) => `${hours}h ago`,
    yesterday: "Yesterday",
    daysAgo: (days: number) => `${days}d ago`,
    weeksAgo: (weeks: number) => `${weeks}w ago`,
    monthsAgo: (months: number) => `${months}mo ago`,
  },
  
  // Notification messages
  messages: {
    comment: (actorName: string, metadata?: any) => 
      `${actorName} commented on your ${metadata?.source_type || 'post'}`,
    like: (actorName: string, metadata?: any) => 
      `${actorName} liked your ${metadata?.source_type || 'post'}`,
    confirm: (actorName: string) => 
      `${actorName} confirmed your observation`,
    reject: (actorName: string) => 
      `${actorName} rejected your observation`,
    follow: (actorName: string) => 
      `${actorName} started following you`,
    mention: (actorName: string, metadata?: any) => 
      `${actorName} mentioned you in a ${metadata?.source_type || 'post'}`,
    file_upload: (actorName: string, metadata?: any) => 
      `${actorName} uploaded ${metadata?.file_name || 'a file'}`,
  },
  
  // Empty states
  empty: {
    all: "No notifications yet",
    unread: "No unread notifications",
    archive: "No archived notifications",
  },

  // Settings
  'settings.permission': 'Allow notifications',

  // HeroUI Alert notification types
  'zone_entry.title': 'рџљЁ Danger Zone Alert',
  'zone_entry.message': 'You have entered a high-risk area. Stay alert and follow safety recommendations.',
  'zone_entry.action': 'Safety Tips',

  'time_risk.title': 'вљ пёЏ Time-Based Warning',
  'time_risk.message': 'Current time increases safety risks in this area. Additional caution is recommended.',
  'time_risk.action': 'Show Alternatives',

  'incident_nearby.title': 'рџ”” Incident Nearby',
  'incident_nearby.message': 'A security incident has been registered in your vicinity.',
  'incident_nearby.action': 'Learn More',

  'weather_risk.title': 'рџЊ§пёЏ Weather Risk',
  'weather_risk.message': 'Current weather conditions may affect safety in this area.',
  'weather_risk.action': 'Weather Forecast',

  'crowd_density.title': 'рџ‘Ґ Crowd Detected',
  'crowd_density.message': 'High crowd density detected. Consider alternative routes.',
  'crowd_density.action': 'Find Route',

  'ai_prediction.title': 'рџ§  AI Safety Prediction',
  'ai_prediction.message': 'Our AI system predicts increased risk based on current patterns.',
  'ai_prediction.action': 'Learn More',

  'traffic_alert.title': 'рџљ— Traffic Information',
  'traffic_alert.message': 'Updated traffic conditions information for your route.',
  'traffic_alert.action': 'View Route',

  'success.title': 'вњ… Success',
  'success.message': 'Action completed successfully.',
  'success.action': 'Continue',

  'error.title': 'вќЊ Error',
  'error.message': 'An error occurred. Please try again.',
  'error.action': 'Retry',

  'info.title': 'в„№пёЏ Information',
  'info.message': 'New information is available.',
  'info.action': 'View',

  'warning.title': 'вљ пёЏ Warning',
  'warning.message': 'Please pay attention to this important notification.',
  'warning.action': 'Understood',

  'default.title': 'рџ”” Notification',
  'default.message': 'You have a new notification.',
  'default.action': 'View',
  
  // Danger Zone notifications
  'dangerZone.entryTitle.level5': 'рџљЁ INSIDE: Extremely High Risk Zone',
  'dangerZone.entryTitle.level4': 'рџљЁ INSIDE: High Risk Zone',
  'dangerZone.entryTitle.level3': 'рџљЁ INSIDE: Elevated Risk Zone',
  'dangerZone.entryTitle.level2': 'рџљЁ INSIDE: Moderate Risk Zone',
  'dangerZone.entryTitle.level1': 'рџљЁ INSIDE: Caution Zone',
  
  'dangerZone.entryMessage': 'You are in a high-risk area "{zoneName}"',
  
  'dangerZone.proximityTitle.level5': 'вљ пёЏ APPROACHING: Extremely High Risk Zone',
  'dangerZone.proximityTitle.level4': 'вљ пёЏ APPROACHING: High Risk Zone',
  'dangerZone.proximityTitle.level3': 'вљ пёЏ APPROACHING: Elevated Risk Zone',
  'dangerZone.proximityTitle.level2': 'вљ пёЏ APPROACHING: Moderate Risk Zone',
  'dangerZone.proximityTitle.level1': 'вљ пёЏ APPROACHING: Caution Zone',
  
  'dangerZone.proximityMessage': 'You are approaching a high-risk area "{zoneName}" ({distance}m)',
  
  'dangerZone.predictiveTitle': 'рџ”® WARNING: Moving towards danger zone',
  'dangerZone.predictiveMessage': 'Based on your current direction, you are approaching area "{zoneName}" (risk: {riskLevel}/5). Consider changing your route.',
  
  'dangerZone.nearBy': 'Near {zoneName}',
  'dangerZone.directionTo': 'Direction to {zoneName}',
  
  // Suggested actions - flattened for TranslationModule compatibility
  'dangerZone.actions.basic.0': 'Stay alert',
  'dangerZone.actions.basic.1': 'Do not display valuable items',
  'dangerZone.actions.basic.2': 'Avoid using phone on the street',
  
  'dangerZone.actions.highRisk.inside.0': 'IMMEDIATELY leave this area',
  'dangerZone.actions.highRisk.inside.1': 'Move to crowded places',
  'dangerZone.actions.highRisk.inside.2': 'Call a taxi if possible',
  'dangerZone.actions.highRisk.inside.3': 'Notify family of your location',
  
  'dangerZone.actions.highRisk.approaching.0': 'Avoid entering this area',
  'dangerZone.actions.highRisk.approaching.1': 'Choose an alternative route',
  'dangerZone.actions.highRisk.approaching.2': 'If you must pass - do it quickly',
  
  'dangerZone.actions.moderate.0': 'Be especially careful',
  'dangerZone.actions.moderate.1': 'Prefer crowded streets',
  'dangerZone.actions.moderate.2': 'Do not linger in this area',
  
  'dangerZone.actions.predictive.0': 'Change your route',
  'dangerZone.actions.predictive.1': 'Choose an alternative path',
  'dangerZone.actions.predictive.2': 'Consider using public transportation',
  'dangerZone.actions.predictive.3': 'Notify family of your route',
  
  'dangerZone.actions.timeSpecific.night.0': 'Avoid walking alone at night',
  'dangerZone.actions.timeSpecific.night.1': 'Use well-lit streets',
  'dangerZone.actions.timeSpecific.night.2': 'Try to stay in groups',
  
  'dangerZone.actions.timeSpecific.evening.0': 'Be especially vigilant',
  'dangerZone.actions.timeSpecific.evening.1': 'Avoid isolated areas',
  'dangerZone.actions.timeSpecific.evening.2': 'Keep emergency contacts handy',
  
  // NEW: Unified danger zone notifications with call-to-action
  'dangerZone.unified.nearTitle': 'Zone Alert',
  'dangerZone.unified.nearMessage': 'You are near a risk zone. Open RADAR for more details and stay aware.',
  
  'dangerZone.unified.insideTitle': 'Zone Alert', 
  'dangerZone.unified.insideMessage': 'You are inside a risk zone. Open RADAR to see more information and decide your next step.',
} as const; 

