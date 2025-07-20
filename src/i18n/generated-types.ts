// Автогенерируемые типы для type-safe переводов
// Этот файл будет автоматически обновляться при изменении переводов

// Типы для модуля auth
export type AuthKeys = 
  | 'welcome'
  | 'signIn'
  | 'signUp'
  | 'email'
  | 'password'
  | 'confirmPassword'
  | 'fullName'
  | 'phone'
  | 'signInToAccount'
  | 'createNewAccount'
  | 'alreadyHaveAccount'
  | 'dontHaveAccount'
  | 'welcomeBack'
  | 'createAccountTitle'
  | 'loginDescription'
  | 'registerDescription'
  | 'loginWithGoogle'
  | 'orContinueWith'
  | 'fullNamePlaceholder'
  | 'nickname'
  | 'nicknamePlaceholder'
  | 'emailPlaceholder'
  | 'passwordPlaceholder'
  | 'confirmPasswordPlaceholder'
  | 'forgotPassword'
  | 'loginButton'
  | 'registerButton'
  | 'noAccount'
  | 'hasAccount'
  | 'termsText'
  | 'termsOfService'
  | 'and'
  | 'privacyPolicy'
  | 'accountCreated'
  | 'checkEmail'
  | 'loginSuccess'
  | 'passwordMinLength'
  | 'passwordUppercase'
  | 'passwordLowercase'
  | 'passwordNumber'
  | 'passwordSpecial'
  | 'passwordsNotMatch';

// Типы для модуля navigation
export type NavigationKeys =
  | 'home'
  | 'community'
  | 'wanted'
  | 'profile'
  | 'map'
  | 'reports'
  | 'settings';

// Типы для модуля community
export type CommunityKeys =
  | 'title'
  | 'newPost'
  | 'writePost'
  | 'postPlaceholder'
  | 'submitPost'
  | 'anonymous'
  | 'confirmations'
  | 'rejections'
  | 'comments'
  | 'addComment'
  | 'commentPlaceholder'
  | 'submitComment'
  | 'loadingPosts'
  | 'noPosts'
  | 'loadingComments'
  | 'noComments'
  | 'postSubmitted'
  | 'commentSubmitted'
  | 'errorSubmitting'
  | 'errorLoading'
  | 'deletePost'
  | 'confirmDelete'
  | 'postDeleted'
  | 'errorDeleting';

// Типы для модуля incidents
export type IncidentsKeys =
  | 'title'
  | 'reportIncident'
  | 'typeLabel'
  | 'descriptionLabel'
  | 'locationLabel'
  | 'submitReport'
  | 'incidentReported'
  | 'errorReporting'
  | 'loadingIncidents'
  | 'noIncidents'
  | 'severityLow'
  | 'severityMedium'
  | 'severityHigh'
  | 'severityCritical'
  | 'statusActive'
  | 'statusResolved'
  | 'statusInvestigating'
  | 'typeAccident'
  | 'typeCrime'
  | 'typeEmergency'
  | 'typeWeather'
  | 'typeTraffic'
  | 'typeOther'
  | 'confirmIncident'
  | 'rejectIncident'
  | 'viewDetails'
  | 'addComment'
  | 'deleteIncident'
  | 'editIncident';

// Типы для модуля wanted
export type WantedKeys =
  | 'title'
  | 'searchPerson'
  | 'addPerson'
  | 'personName'
  | 'personAge'
  | 'personDescription'
  | 'lastSeen'
  | 'contactInfo'
  | 'submitReport'
  | 'personReported'
  | 'errorReporting'
  | 'loadingPersons'
  | 'noPersons'
  | 'statusMissing'
  | 'statusFound'
  | 'statusInvestigating'
  | 'viewDetails'
  | 'markAsFound'
  | 'addSighting'
  | 'sightingLocation'
  | 'sightingTime'
  | 'sightingDescription'
  | 'submitSighting'
  | 'sightingReported'
  | 'errorSubmittingSighting'
  | 'deletePerson'
  | 'editPerson';

// Типы для модуля profile
export type ProfileKeys =
  | 'title'
  | 'editProfile'
  | 'settings'
  | 'logout'
  | 'personalInfo'
  | 'accountSettings'
  | 'notifications'
  | 'privacy'
  | 'language'
  | 'theme'
  | 'about'
  | 'support'
  | 'termsOfUse'
  | 'privacyPolicy'
  | 'version'
  | 'changePassword'
  | 'deleteAccount'
  | 'saveChanges'
  | 'discardChanges'
  | 'profileUpdated'
  | 'errorUpdating'
  | 'confirmLogout'
  | 'confirmDeleteAccount'
  | 'accountDeleted'
  | 'errorDeleting'
  | 'level'
  | 'xp'
  | 'badges'
  | 'achievements'
  | 'statistics'
  | 'reportsSubmitted'
  | 'incidentsReported'
  | 'communityPosts'
  | 'helpfulVotes'
  | 'joinDate'
  | 'lastActive'
  | 'profileVisibility'
  | 'publicProfile'
  | 'privateProfile'
  | 'contactPreferences'
  | 'emailNotifications'
  | 'pushNotifications'
  | 'smsNotifications'
  | 'username'
  | 'usernameEdit'
  | 'usernameEditTitle'
  | 'usernameEditDescription'
  | 'usernameLabel'
  | 'usernamePlaceholder'
  | 'usernameAlreadyTaken'
  | 'usernameInvalid'
  | 'usernameUpdated'
  | 'usernameSave'
  | 'usernameCancel'
  | 'noBioYet';

// Типы для модуля notifications
export type NotificationKeys =
  | 'title'
  | 'markAllRead'
  | 'clearAll'
  | 'noNotifications'
  | 'loadingNotifications'
  | 'newIncident'
  | 'incidentUpdate'
  | 'communityPost'
  | 'wantedUpdate'
  | 'systemMessage'
  | 'markAsRead'
  | 'delete'
  | 'notificationRead'
  | 'notificationDeleted'
  | 'errorLoading'
  | 'errorMarking'
  | 'errorDeleting';

// Типы для модуля common
export type CommonKeys =
  | 'loading'
  | 'error'
  | 'success'
  | 'warning'
  | 'info'
  | 'ok'
  | 'cancel'
  | 'save'
  | 'delete'
  | 'edit'
  | 'view'
  | 'close'
  | 'back'
  | 'next'
  | 'previous'
  | 'submit'
  | 'search'
  | 'filter'
  | 'sort'
  | 'refresh'
  | 'retry'
  | 'confirm'
  | 'yes'
  | 'no'
  | 'maybe'
  | 'unknown'
  | 'required'
  | 'optional'
  | 'invalidInput'
  | 'networkError'
  | 'serverError'
  | 'notFound'
  | 'unauthorized'
  | 'forbidden'
  | 'timeout'
  | 'offline'
  | 'online'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'syncing'
  | 'synced'
  | 'pending'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'active'
  | 'inactive'
  | 'enabled'
  | 'disabled'
  | 'public'
  | 'private'
  | 'draft'
  | 'published'
  | 'archived'
  | 'today'
  | 'yesterday'
  | 'tomorrow'
  | 'thisWeek'
  | 'lastWeek'
  | 'nextWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'nextMonth'
  | 'thisYear'
  | 'lastYear'
  | 'nextYear';

// Типы для модуля onboarding
export type OnboardingKeys =
  | 'stepLocation'
  | 'stepNotifications'
  | 'stepWelcome'
  | 'locationTitle'
  | 'locationDescription'
  | 'locationButton'
  | 'notificationsTitle'
  | 'notificationsDescription'
  | 'notificationsButton'
  | 'welcomeTitle'
  | 'welcomeDescription'
  | 'welcomeButton'
  | 'skip'
  | 'later'
  | 'stepProgress'
  | 'locationSuccess'
  | 'notificationsSuccess';

// Типы для модуля errors
export type ErrorKeys =
  | 'networkError'
  | 'serverError'
  | 'validationError'
  | 'authError'
  | 'permissionError'
  | 'notFoundError'
  | 'timeoutError'
  | 'unknownError'
  | 'tryAgain'
  | 'contactSupport'
  | 'errorCode'
  | 'errorMessage'
  | 'errorDetails'
  | 'reportError'
  | 'errorReported'
  | 'invalidEmail'
  | 'invalidPassword'
  | 'invalidInput'
  | 'requiredField'
  | 'fieldTooShort'
  | 'fieldTooLong'
  | 'invalidFormat'
  | 'passwordTooWeak'
  | 'emailExists'
  | 'userNotFound'
  | 'incorrectCredentials'
  | 'accountLocked'
  | 'sessionExpired'
  | 'insufficientPermissions';

// Составные типы для модулей
export interface TypedTranslationKeys {
  auth: AuthKeys;
  navigation: NavigationKeys;
  community: CommunityKeys;
  incidents: IncidentsKeys;
  wanted: WantedKeys;
  profile: ProfileKeys;
  notifications: NotificationKeys;
  common: CommonKeys;
  onboarding: OnboardingKeys;
  errors: ErrorKeys;
}

// Тип для полных ключей с модулем (например, 'auth.welcome')
export type FullTranslationKey = 
  | `auth.${AuthKeys}`
  | `navigation.${NavigationKeys}`
  | `community.${CommunityKeys}`
  | `incidents.${IncidentsKeys}`
  | `wanted.${WantedKeys}`
  | `profile.${ProfileKeys}`
  | `notifications.${NotificationKeys}`
  | `common.${CommonKeys}`
  | `onboarding.${OnboardingKeys}`
  | `errors.${ErrorKeys}`;

// Тип для legacy ключей (без модуля)
export type LegacyTranslationKey = 
  | AuthKeys
  | NavigationKeys
  | CommunityKeys
  | IncidentsKeys
  | WantedKeys
  | ProfileKeys
  | NotificationKeys
  | CommonKeys
  | OnboardingKeys
  | ErrorKeys;

// Универсальный тип ключа (поддерживает и новые, и legacy ключи)
export type TranslationKey = FullTranslationKey | LegacyTranslationKey;

// Типизированная функция перевода
export interface TypedTranslationFunction {
  (key: TranslationKey, options?: Record<string, string | number>): string;
}

// Типизированная конфигурация языка
export interface TypedLanguageConfig {
  language: string;
  setLanguage: (lang: string) => void;
  t: TypedTranslationFunction;
}

// Утилитарные типы для извлечения ключей модуля
export type ExtractModuleKeys<T extends keyof TypedTranslationKeys> = TypedTranslationKeys[T];

// Тип для проверки валидности ключа
export type IsValidKey<T extends string> = T extends TranslationKey ? true : false; 