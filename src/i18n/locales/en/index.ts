import { LocaleStructure } from "../../types";
import { authEn } from "./auth";
import { navigationEn } from "./navigation";
import { communityEn } from "./community";
import { incidentsEn } from "./incidents";
import { wantedEn } from "./wanted";
import { profileEn } from "./profile";
import { notificationsEn } from "./notifications";
import { friendsEn } from "./friends";
import { commonEn } from "./common";
import { errorsEn } from "./errors";
import { onboarding } from "./onboarding";

export const en: LocaleStructure = {
  auth: authEn,
  navigation: navigationEn,
  community: communityEn,
  incidents: incidentsEn,
  wanted: wantedEn,
  profile: profileEn,
  notifications: notificationsEn,
  friends: friendsEn,
  common: commonEn,
  errors: errorsEn,
  onboarding: onboarding,
}; 