import {appLanguages} from '@atb/translations';

export const preference_screenAlternatives = [
  'assistant',
  'departures',
  'ticketing',
] as const;

export type Preference_ScreenAlternatives =
  (typeof preference_screenAlternatives)[number];

export type Preference_Language = (typeof appLanguages)[number];

export type UserPreferences = {
  startScreen?: Preference_ScreenAlternatives;
  colorScheme?: 'light' | 'dark';
  overrideSystemAppearance?: boolean;
  useAndroidSystemFont?: boolean;
  language?: Preference_Language;
  useSystemLanguage?: boolean;
  defaultUserTypeString?: string;
  departuresShowOnlyFavorites?: boolean;
  showTestIds?: boolean;
  hideProductDescriptions?: boolean;
  debugShowSeconds?: boolean;
  // A toggle inside the accessibility settings: it only disables the travel aid feature in the app,
  // not the entire accessibility settings
  journeyAidEnabled?: boolean;
  debugPredictionInaccurate?: boolean;
  debugShowProgressBetweenStops?: boolean;
  debugShowEmpiricalDelay?: boolean;
  showShmoTesting?: boolean;
  /**
   * Debug only: forces the booking status shown on trip details for trips
   * with preselected legs (e.g. express boat booking trips).
   */
  debugTripBookingStatus?: DebugTripBookingStatus;
};

export const DEBUG_TRIP_BOOKING_STATUSES = [
  'loading',
  'cancelled',
  'sold_out',
  'closed',
  'few_seats',
  'unknown',
] as const;
export type DebugTripBookingStatus =
  (typeof DEBUG_TRIP_BOOKING_STATUSES)[number];

export type PreferenceItem = keyof UserPreferences;
