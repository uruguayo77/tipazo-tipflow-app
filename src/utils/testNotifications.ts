import { supabase } from '../integrations/supabase/client';

export const createTestNotification = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .rpc('create_notification', {
        p_user_id: userId,
        p_type: 'system_alert',
        p_title: 'Test Notification',
        p_message: 'This is a test notification to verify the system is working correctly.',
        p_priority: 'medium',
        p_data: { test: true },
        p_category: 'test'
      });

    if (error) {
      console.error('Error creating test notification:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Error in createTestNotification:', err);
    return null;
  }
};

export const createFriendRequestNotification = async (userId: string, fromUserName: string) => {
  try {
    const { data, error } = await supabase
      .rpc('create_notification', {
        p_user_id: userId,
        p_type: 'friend_request',
        p_title: 'New Friend Request',
        p_message: `${fromUserName} sent you a friend request`,
        p_priority: 'medium',
        p_data: { from_user: fromUserName },
        p_category: 'social'
      });

    if (error) {
      console.error('Error creating friend request notification:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Error in createFriendRequestNotification:', err);
    return null;
  }
};

export const createIncidentNotification = async (userId: string, incidentType: string, location: string) => {
  try {
    const { data, error } = await supabase
      .rpc('create_notification', {
        p_user_id: userId,
        p_type: 'incident_nearby',
        p_title: 'Incident Nearby',
        p_message: `A ${incidentType} incident was reported near ${location}`,
        p_priority: 'high',
        p_data: { incident_type: incidentType, location },
        p_category: 'safety'
      });

    if (error) {
      console.error('Error creating incident notification:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Error in createIncidentNotification:', err);
    return null;
  }
}; 