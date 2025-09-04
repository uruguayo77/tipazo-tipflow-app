import { translateText } from '../i18n/utils/translations';

/**
 * Центральный сервис для всех унифицированных уведомлений RADAR
 * Обеспечивает консистентность текстов и стилей всех уведомлений
 */
export class UnifiedNotificationService {
  
  /**
   * Получить унифицированные тексты для уведомлений об инцидентах
   */
  static getIncidentNotification() {
    return {
      title: translateText('notifications.unified.incidentNearby.title'),
      message: translateText('notifications.unified.incidentNearby.message'),
      callToAction: translateText('notifications.unified.incidentNearby.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для запросов дружбы
   */
  static getFriendRequestNotification() {
    return {
      title: translateText('notifications.unified.friendRequest.title'),
      message: translateText('notifications.unified.friendRequest.message'),
      callToAction: translateText('notifications.unified.friendRequest.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для принятых запросов дружбы
   */
  static getFriendAcceptedNotification() {
    return {
      title: translateText('notifications.unified.friendAccepted.title'),
      message: translateText('notifications.unified.friendAccepted.message'),
      callToAction: translateText('notifications.unified.friendAccepted.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для сообщества
   */
  static getCommunityPostNotification() {
    return {
      title: translateText('notifications.unified.communityPost.title'),
      message: translateText('notifications.unified.communityPost.message'),
      callToAction: translateText('notifications.unified.communityPost.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для комментариев сообщества
   */
  static getCommunityCommentNotification() {
    return {
      title: translateText('notifications.unified.communityComment.title'),
      message: translateText('notifications.unified.communityComment.message'),
      callToAction: translateText('notifications.unified.communityComment.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для экстренных уведомлений
   */
  static getEmergencyNotification() {
    return {
      title: translateText('notifications.unified.emergency.title'),
      message: translateText('notifications.unified.emergency.message'),
      callToAction: translateText('notifications.unified.emergency.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для трафика
   */
  static getTrafficNotification() {
    return {
      title: translateText('notifications.unified.traffic.title'),
      message: translateText('notifications.unified.traffic.message'),
      callToAction: translateText('notifications.unified.traffic.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для админских уведомлений
   */
  static getAdminNotification() {
    return {
      title: translateText('notifications.unified.admin.title'),
      message: translateText('notifications.unified.admin.message'),
      callToAction: translateText('notifications.unified.admin.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для уведомлений о разыскиваемых
   */
  static getWantedPersonNotification() {
    return {
      title: translateText('notifications.unified.wantedPerson.title'),
      message: translateText('notifications.unified.wantedPerson.message'),
      callToAction: translateText('notifications.unified.wantedPerson.callToAction')
    };
  }

  /**
   * Получить унифицированные тексты для системных уведомлений
   */
  static getSystemNotification() {
    return {
      title: translateText('notifications.unified.system.title'),
      message: translateText('notifications.unified.system.message'),
      callToAction: translateText('notifications.unified.system.callToAction')
    };
  }

  /**
   * Получить приоритет уведомления по типу
   */
  static getPriorityByType(type: string): 'low' | 'medium' | 'high' | 'urgent' {
    switch (type) {
      case 'emergency':
      case 'wantedPerson':
        return 'urgent';
      case 'incident':
      case 'admin':
        return 'high';
      case 'friendRequest':
      case 'traffic':
        return 'medium';
      case 'community':
      case 'system':
      default:
        return 'low';
    }
  }

  /**
   * Получить иконку для типа уведомления
   */
  static getIconByType(type: string): string {
    switch (type) {
      case 'incident': return '🚨';
      case 'friendRequest': return '👥';
      case 'community': return '💬';
      case 'emergency': return '🚨';
      case 'traffic': return '🚗';
      case 'admin': return '⚙️';
      case 'wantedPerson': return '🔍';
      case 'system': return 'ℹ️';
      default: return '🔔';
    }
  }
} 