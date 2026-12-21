import {TripPattern} from '@atb/api/types/trips';
import {StoredTripPatternsTexts, useTranslation} from '@atb/translations';
import {useMemo} from 'react';
import {useStoredTripPatterns} from './StoredTripPatternsContext';
import {Button} from '@atb/components/button';
import {Save, SaveFill} from '@atb/assets/svg/mono-icons/actions';
import {getAnalytics, logEvent} from '@react-native-firebase/analytics';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useAnalyticsContext} from '@atb/modules/analytics';
import {useFirestoreConfigurationContext} from '@atb/modules/configuration';
import {getTripPatternAnalytics} from '@atb/screen-components/travel-details-screens';
import {AccessibilityInfo} from 'react-native';

type SaveTripPatternButtonComponentProps = {
  tripPattern: TripPattern;
  now: number;
};

export const SaveTripPatternButtonComponent: React.FC<
  SaveTripPatternButtonComponentProps
> = ({tripPattern, now}) => {
  const {isSaveTripsEnabled} = useFeatureTogglesContext();
  const {
    addTripPattern,
    removeTripPattern,
    isTripPatternStored,
    canAddTripPattern,
  } = useStoredTripPatterns();
  const {t} = useTranslation();
  const posthogAnalytics = useAnalyticsContext();
  const {fareZones} = useFirestoreConfigurationContext();

  const canAdd = useMemo(() => {
    return canAddTripPattern(tripPattern);
  }, [tripPattern, canAddTripPattern]);

  const isStored = useMemo(() => {
    if (!canAdd) {
      return false;
    }

    return isTripPatternStored(tripPattern);
  }, [tripPattern, isTripPatternStored, canAdd]);

  if (!isSaveTripsEnabled || !canAdd) {
    return null;
  }

  return (
    <Button
      surfaceColor="accent"
      accessibilityHint={
        isStored
          ? t(StoredTripPatternsTexts.saveTripPatternButton.removeTrip.a11yHint)
          : t(StoredTripPatternsTexts.saveTripPatternButton.saveTrip.a11yHint)
      }
      onPress={() => {
        if (isStored) {
          logEvent(getAnalytics(), 'click_trip_remove_button');
          posthogAnalytics.logEvent(
            'Trip details',
            'Trip removed',
            getTripPatternAnalytics(tripPattern, fareZones, now),
          );
          removeTripPattern(tripPattern);
          setTimeout(
            () =>
              AccessibilityInfo.announceForAccessibility(
                t(
                  StoredTripPatternsTexts.saveTripPatternButton.removeTrip
                    .a11yAnnouncement,
                ),
              ),
            100,
          );
        } else {
          logEvent(getAnalytics(), 'click_trip_save_button');
          posthogAnalytics.logEvent(
            'Trip details',
            'Trip saved',
            getTripPatternAnalytics(tripPattern, fareZones, now),
          );
          addTripPattern(tripPattern);
          setTimeout(
            () =>
              AccessibilityInfo.announceForAccessibility(
                t(
                  StoredTripPatternsTexts.saveTripPatternButton.saveTrip
                    .a11yAnnouncement,
                ),
              ),
            100,
          );
        }
      }}
      text={
        isStored
          ? t(StoredTripPatternsTexts.saveTripPatternButton.removeTrip.text)
          : t(StoredTripPatternsTexts.saveTripPatternButton.saveTrip.text)
      }
      leftIcon={isStored ? {svg: SaveFill} : {svg: Save}}
      expanded={true}
      accessibilityRole="button"
      accessible={true}
      mode="secondary"
    />
  );
};
