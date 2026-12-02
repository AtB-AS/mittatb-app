import {StyleProp, View, ViewStyle} from 'react-native';
import {useAnnouncementsContext} from '@atb/modules/announcements';
import {ScrollView} from 'react-native-gesture-handler';
import {AnnouncementSection} from './AnnouncementSection';
import {DashboardTexts, useTranslation} from '@atb/translations';
import {isWithinTimeRange} from '@atb/utils/is-within-time-range';
import {StyleSheet} from '@atb/theme';
import {useAccessibilityContext} from '@atb/modules/accessibility';
import {useTimeContext} from '@atb/modules/time';
import {useFareContracts} from '@atb/modules/ticketing';
import {ContentHeading} from '@atb/components/heading';
import {useStableLocation} from '@atb/modules/geolocation';
import {useGetEnrollments} from '@atb/modules/enrollment';
import {useFirestoreConfigurationContext} from '@atb/modules/configuration';
import {findZoneInLocation} from '@atb/utils/use-find-zone-in-location';
import {useMemo} from 'react';
import Animated, {LinearTransition} from 'react-native-reanimated';
import {ONE_MINUTE_MS} from '@atb/utils/durations';
import {useFullWidthScrollStyles} from '@atb/components/screen-view';

type Props = {
  style?: StyleProp<ViewStyle>;
  isFocused: boolean;
};

export const Announcements = ({style, isFocused}: Props) => {
  const {findAnnouncements} = useAnnouncementsContext();
  const {t} = useTranslation();

  const {serverNow} = useTimeContext(
    isFocused ? ONE_MINUTE_MS : ONE_MINUTE_MS * 2,
  );
  const {fareContracts: validFareContracts} = useFareContracts(
    {availability: 'available', status: 'valid'},
    serverNow,
  );
  const hasValidFareContract = validFareContracts.length > 0;

  const enrollmentIds = useGetEnrollments().map((e) => e.programId);

  const styles = useStyle();
  const fullWidthScrollStyles = useFullWidthScrollStyles();
  const {isScreenReaderEnabled} = useAccessibilityContext();

  const {fareZone, cityZone, carPoolingZone} = useZones();

  const ruleVariables = {
    hasValidFareContract,
    fareZoneId: fareZone?.id ?? null,
    cityZoneId: cityZone?.id ?? null,
    carPoolingZoneId: carPoolingZone?.id ?? null,
    enrollmentIds,
  };

  const filteredAnnouncements = findAnnouncements(ruleVariables).filter((a) =>
    isWithinTimeRange(a, serverNow),
  );

  if (filteredAnnouncements.length === 0) return null;

  const showHorizontally =
    !isScreenReaderEnabled && filteredAnnouncements.length > 1;

  return (
    <Animated.View
      style={[style, styles.container]}
      testID="announcements"
      layout={LinearTransition}
    >
      <View style={styles.headerWrapper}>
        <ContentHeading text={t(DashboardTexts.announcements.header)} />
      </View>
      <ScrollView
        style={fullWidthScrollStyles.scrollView}
        contentContainerStyle={[
          styles.scrollView,
          fullWidthScrollStyles.scrollViewContent,
        ]}
        horizontal={showHorizontally}
        showsHorizontalScrollIndicator={false}
      >
        {filteredAnnouncements.map((a) => (
          <AnnouncementSection
            key={a.id}
            announcement={a}
            style={showHorizontally && styles.announcement}
          />
        ))}
      </ScrollView>
    </Animated.View>
  );
};

const useStyle = StyleSheet.createThemeHook((theme, _, {width}) => ({
  container: {
    rowGap: theme.spacing.small,
  },
  headerWrapper: {
    marginHorizontal: theme.spacing.medium,
  },
  scrollView: {
    paddingHorizontal: theme.spacing.medium,
    gap: theme.spacing.medium,
  },
  announcement: {
    width: width * 0.9 - 2 * theme.spacing.medium,
  },
}));

const useZones = () => {
  const location = useStableLocation();

  const {carPoolingZones, fareZones, cityZones} =
    useFirestoreConfigurationContext();

  const {carPoolingZone, fareZone, cityZone} = useMemo(() => {
    const carPoolingZone = findZoneInLocation(location, carPoolingZones);
    const fareZone = findZoneInLocation(location, fareZones);
    const cityZone = findZoneInLocation(location, cityZones);
    return {carPoolingZone, fareZone, cityZone};
  }, [location, carPoolingZones, fareZones, cityZones]);

  return {carPoolingZone, fareZone, cityZone};
};
