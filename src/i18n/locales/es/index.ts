import { LocaleStructure } from '../../types';
import { auth } from './auth';
import { navigation } from './navigation';
import { community } from './community';
import { incidents } from './incidents';
import { wanted } from './wanted';
import { profileEs as profile } from './profile';
import { notificationsEs as notifications } from './notifications';
import { friendsEs as friends } from './friends';
import { common } from './common';
import { errors } from './errors';
import { onboarding } from './onboarding';

export const es: LocaleStructure = {
  auth,
  navigation,
  community,
  incidents,
  wanted,
  profile,
  notifications,
  friends,
  common,
  errors,
  onboarding,
};

// Экспортируем также отдельные модули для обратной совместимости
export { auth, common, community, errors, incidents, navigation, notifications, onboarding, profile, wanted }; 