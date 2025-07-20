import { TranslationModule } from '../../types';

export const incidentsEn: TranslationModule = {
  // Main screen
  neighborhood: 'Neighborhood',
  activity: 'Activity',
  quickActions: 'Quick Actions',
  reportIncident: 'Report Incident',
  viewReports: 'View Reports',
  recentActivity: 'Recent Activity',
  safetyScore: 'Safety Score',
  
  // Incident types
  typeLabel: 'Type',
  dateLabel: 'Date',
  other: 'Other',
  theft: 'Theft',
  assault: 'Assault',
  vandalism: 'Vandalism',
  suspicious: 'Suspicious Activity',
  traffic_accident: 'Traffic Accident',
  
  // Incident status
  incidentPendingDeletion: 'This incident will be deleted in 30 minutes due to high rejection rate',
  errorSavingReaction: 'Error saving your reaction',
  incidentDeleted: 'Incident Deleted',
  incidentDeletedMessage: 'The incident has been deleted successfully.',
  
  // Comments
  addCommentPlaceholder: 'Add your comment...',
  postAnonymously: 'Post anonymously',
  anonymous: 'Anonymous',
  errorAddingComment: 'Error adding comment',
  
  // Historical markers
  historyMarkersEnabled: 'Historical Markers',
  historyMarkersEnabledDesc: 'Show historical incident markers on the map',
  
  // Demo incidents for onboarding
  demoIncidents: [
    '0.3 km from you — Armed robbery at Main St. Avoid area.',
    '0.15 km from you — Car accident on Highway 101. Traffic delays.',
    '0.8 km from you — Suspicious activity near Central Park. Stay alert.',
    '0.5 km from you — Fire emergency on Oak Avenue. Emergency services responding.'
  ],
  
  // Severity levels
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}; 