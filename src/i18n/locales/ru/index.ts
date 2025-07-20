import { LocaleStructure } from '../../types';
import { auth } from './auth';
import { common } from './common';
import { community } from './community';
import { errors } from './errors';
import { incidentsRu } from './incidents';
import { navigation } from './navigation';
import { notificationsRu as notifications } from './notifications';
import { profile } from './profile';
import { wantedRu } from './wanted';

export const ru: LocaleStructure = {
  auth,
  common,
  community,
  errors,
  incidents: incidentsRu,
  navigation,
  notifications,
  profile,
  wanted: wantedRu,
};
