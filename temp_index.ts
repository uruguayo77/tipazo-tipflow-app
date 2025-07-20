import { LocaleStructure } from '../../types';
import { authRu } from './auth';
import { navigationRu } from './navigation';
import { communityRu } from './community';
import { incidentsRu } from './incidents';
import { wantedRu } from './wanted';
import { profileRu } from './profile';
import { notificationsRu } from './notifications';
import { commonRu } from './common';
import { errorsRu } from './errors';

export const ru: LocaleStructure = {
  auth: authRu,
  navigation: navigationRu,
  community: communityRu,
  incidents: incidentsRu,
  wanted: wantedRu,
  profile: profileRu,
  notifications: notificationsRu,
  common: commonRu,
  errors: errorsRu,
}; 