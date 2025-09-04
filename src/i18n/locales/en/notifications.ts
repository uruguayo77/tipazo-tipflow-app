import { TranslationModule } from '../../types';

export const notificationsEn = {
  // Notification Center
  notifications: 'Notifications',
  noNotifications: 'No notifications',
  markAllAsRead: 'Mark all as read',
  deleteAll: 'Delete all',
  
  // Tabs
  all: 'All',
  unread: 'Unread',
  archive: 'Archive',
  
  // Empty states
  empty: {
    all: 'No notifications yet',
    unread: 'No unread notifications',
    archive: 'No archived notifications'
  },
  
  // Notification Settings
  notificationSettings: 'Notification Settings',
  
  // Proximity Notifications Group
  proximityNotifications: 'Safety & Incidents',
  proximityNotificationsDesc: 'Notifications about nearby incidents, emergency alerts and activity',
  incidentNearby: 'Incidents Nearby',
  incidentNearbyDesc: 'Alert when dangerous incidents are reported near you',
  friendNearby: 'Friends Nearby', 
  friendNearbyDesc: 'Notify when friends are in your vicinity',
  areaActivity: 'Area Activity',
  areaActivityDesc: 'Updates about high incident activity in your area',
  
  // Admin Notifications Group
  adminNotifications: 'Administration',
  adminNotificationsDesc: 'System and administrative notifications',
  adminAction: 'Admin Actions',
  adminActionDesc: 'Notifications about administrative actions and updates',
  emergencyAlert: 'Emergency Alerts',
  emergencyAlertDesc: 'Critical emergency notifications and warnings',
  
  // Social Notifications Group
  socialNotifications: 'Social & Community',
  socialNotificationsDesc: 'Notifications about friends and community interactions',
  friendRequest: 'Friend Requests',
  friendRequestDesc: 'Notifications when someone sends you a friend request',
  messageReceived: 'Messages Received',
  messageReceivedDesc: 'Notifications when you receive a new message',
  
  // Notification Types
  dangerZoneEntry: 'Danger Zone Entry',
  friendLocationUpdate: 'Friend Location Update', 
  incidentReport: 'Incident Report',
  systemUpdate: 'System Update',
  emergencyBroadcast: 'Emergency Broadcast',
  
  // Push Notification Messages
  incidentNearbyMessage: 'Incident reported near your location. Stay alert.',
  friendNearbyMessage: '{friendName} is nearby',
  emergencyMessage: 'Emergency alert in your area. Check the app for details.',
  
  // Actions
  viewDetails: 'View Details',
  dismiss: 'Dismiss',
  openMap: 'Open Map',
  
  // Status
  delivered: 'Delivered',
  read: 'Read',
  
  // Time
  justNow: 'Just now',
  minutesAgo: '{minutes}m ago',
  hoursAgo: '{hours}h ago',
  daysAgo: '{days}d ago',
  
  // Settings Status
  enabled: 'Enabled',
  disabled: 'Disabled',
  settingsUpdated: 'Settings Updated',
  settingsSaved: 'Notification settings saved successfully',
  settingsError: 'Failed to update notification settings',
  
  // Danger Zone notifications - UNIFIED SIMPLIFIED MESSAGES
  dangerZone: {
    // Simplified unified titles
    insideTitle: 'Zone Alert',
    nearTitle: 'Zone Alert', 
    exitTitle: 'Safety Update',
    
    // Simplified unified messages with call-to-action
    insideMessage: 'You are inside a risk zone. Open RADAR to see more information and decide your next step.',
    nearMessage: 'You are near a risk zone. Open RADAR for more details and stay aware.',
    exitMessage: 'You have left the risk zone. Stay safe and keep RADAR open for continued monitoring.',
    
    // Call to action text
    callToAction: 'Open RADAR for details',
  },

  // UNIFIED NOTIFICATION MESSAGES FOR ALL TYPES
  unified: {
    // Incident notifications
    incidentNearby: {
      title: 'Security Alert',
      message: 'An incident has been reported in your area. Open RADAR to stay informed and take precautions.',
      callToAction: 'Open RADAR for details'
    },
    
    // Friend notifications  
    friendRequest: {
      title: 'Friend Request',
      message: 'Someone wants to connect with you on RADAR. Open the app to accept or decline.',
      callToAction: 'Open RADAR to respond'
    },
    
    friendAccepted: {
      title: 'Friend Added',
      message: 'You have a new friend on RADAR. Open the app to see their updates.',
      callToAction: 'Open RADAR to view'
    },
    
    // Community notifications
    communityPost: {
      title: 'Community Update',
      message: 'There\'s new activity in your community. Open RADAR to see what\'s happening.',
      callToAction: 'Open RADAR to view'
    },
    
    communityComment: {
      title: 'New Comment',
      message: 'Someone commented on community content. Open RADAR to join the conversation.',
      callToAction: 'Open RADAR to reply'
    },
    
    // Emergency notifications
    emergency: {
      title: 'Emergency Alert',
      message: 'Emergency services are active in your area. Open RADAR for safety information.',
      callToAction: 'Open RADAR immediately'
    },
    
    // Traffic notifications
    traffic: {
      title: 'Traffic Update',
      message: 'Traffic conditions have changed on your route. Open RADAR for current information.',
      callToAction: 'Open RADAR for routes'
    },
    
    // Admin notifications
    admin: {
      title: 'System Update',
      message: 'There\'s an important update from RADAR administration. Open the app to learn more.',
      callToAction: 'Open RADAR for info'
    },
    
    // Wanted person notifications
    wantedPerson: {
      title: 'Person Alert',
      message: 'A person of interest has been reported in your area. Open RADAR for safety information.',
      callToAction: 'Open RADAR for details'
    },
    
    // System notifications
    system: {
      title: 'RADAR Update',
      message: 'There\'s a system update or maintenance notice. Open RADAR for more information.',
      callToAction: 'Open RADAR for info'
    }
  }
} as const; 

export const notifications = notificationsEn; 

