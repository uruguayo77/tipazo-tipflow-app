import { useLanguage as useNewLanguage } from './hooks/useLanguage';
import { LanguageConfig } from './types';

/**
 * Legacy compatibility layer для плавной миграции
 * Этот файл обеспечивает 100% обратную совместимость с существующим API
 */

// Экспортируем хук с тем же именем и интерфейсом
export const useLanguage = (): LanguageConfig => {
  const { language, setLanguage, t } = useNewLanguage();
  
  return {
    language,
    setLanguage,
    t: (key: string, options?: Record<string, string | number>) => {
      // Полная обратная совместимость с existing t() calls
      return t(key, options);
    }
  };
};

/**
 * Legacy маппинг старых ключей на новые модули
 * Используется для автоматического определения модуля по ключу
 */
export const legacyKeyMapping: Record<string, string> = {
  // Auth keys
  'welcome': 'auth.welcome',
  'signIn': 'auth.signIn',
  'signUp': 'auth.signUp',
  'email': 'auth.email',
  'password': 'auth.password',
  'confirmPassword': 'auth.confirmPassword',
  'fullName': 'auth.fullName',
  'phone': 'auth.phone',
  'loginWithGoogle': 'auth.loginWithGoogle',
  'forgotPassword': 'auth.forgotPassword',
  'loginButton': 'auth.loginButton',
  'registerButton': 'auth.registerButton',
  
  // Navigation keys
  'home': 'navigation.home',
  'reports': 'navigation.reports',
  'community': 'navigation.community',
  'wanted': 'navigation.wanted',
  'profile': 'navigation.profile',
  'back': 'navigation.back',
  
  // Community keys
  'communityTitle': 'community.communityTitle',
  'yourNeighborhood': 'community.yourNeighborhood',
  'neighborhoodChat': 'community.neighborhoodChat',
  'observations': 'community.observations',
  'quickReport': 'community.quickReport',
  'createThread': 'community.createThread',
  'threadTitle': 'community.threadTitle',
  'messages': 'community.messages',
  'comments': 'community.comments',
  'anonymously': 'community.anonymously',
  'you': 'community.you',
  'confirmed': 'community.confirmed',
  'rejected': 'community.rejected',
  
  // Incident keys
  'reportIncident': 'incidents.reportIncident',
  'recentActivity': 'incidents.recentActivity',
  'safetyScore': 'incidents.safetyScore',
  'typeLabel': 'incidents.typeLabel',
  'dateLabel': 'incidents.dateLabel',
  'other': 'incidents.other',
  'theft': 'incidents.theft',
  'assault': 'incidents.assault',
  'vandalism': 'incidents.vandalism',
  'suspicious': 'incidents.suspicious',
  'traffic_accident': 'incidents.traffic_accident',
  
  // Wanted keys
  'wantedPersons': 'wanted.wantedPersons',
  'addWantedPerson': 'wanted.addWantedPerson',
  'personName': 'wanted.personName',
  'age': 'wanted.age',
  'years': 'wanted.years',
  'yearsOld': 'wanted.yearsOld',
  'description': 'wanted.description',
  'lastSeenLocation': 'wanted.lastSeenLocation',
  'lastSeenDate': 'wanted.lastSeenDate',
  'contactInfo': 'wanted.contactInfo',
  'active': 'wanted.active',
  'caught': 'wanted.caught',
  'inactive': 'wanted.inactive',
  'noPhotoAvailable': 'wanted.noPhotoAvailable',
  'addedBy': 'wanted.addedBy',
  'addedOn': 'wanted.addedOn',
  
  // Profile keys
  'settings': 'profile.settings',
  'level': 'profile.level',
  'xp': 'profile.xp',
  'badges': 'profile.badges',
  'earned': 'profile.earned',
  
  // Common keys
  'appName': 'common.appName',
  'tagline': 'common.tagline',
  'loadingText': 'common.loadingText',
  'loading': 'common.loading',
  'saving': 'common.saving',
  'save': 'common.save',
  'cancel': 'common.cancel',
  'delete': 'common.delete',
  'edit': 'common.edit',
  'create': 'common.create',
  'confirm': 'common.confirm',
  'reject': 'common.reject',
  'send': 'common.send',
  'continue': 'common.continue',
  'close': 'common.close',
  'name': 'common.name',
  'title': 'common.title',
  'date': 'common.date',
  'time': 'common.time',
  'status': 'common.status',
  'type': 'common.type',
  'success': 'common.success',
  'error': 'common.error',
  'warning': 'common.warning',
  
  // Notification keys
  'allowLocationAccess': 'notifications.allowLocationAccess',
  'allowNotifications': 'notifications.allowNotifications',
  'notifications': 'notifications.notifications',
  'pushNotifications': 'notifications.pushNotifications',
  
  // Error keys
  'errorOccurred': 'errors.errorOccurred',
  'tryAgain': 'errors.tryAgain',
  'networkError': 'errors.networkError',
  'permissionDenied': 'errors.permissionDenied',
  'fieldRequired': 'errors.fieldRequired',
  'invalidEmail': 'errors.invalidEmail',
  'invalidPassword': 'errors.invalidPassword',
}; 