import {StopPlaceFragment} from '@atb/api/types/generated/fragments/stop-places';
import {TripPattern} from '@atb/api/types/trips';
import {Ticket} from '@atb/assets/svg/mono-icons/ticketing';
import {Button} from '@atb/components/button';
import {FullScreenView} from '@atb/components/screen-view';
import {
  FareZone,
  useFirestoreConfigurationContext,
} from '@atb/modules/configuration';
// eslint-disable-next-line no-restricted-imports
import {Root_PurchaseOverviewScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {TripDetailsTexts, useTranslation} from '@atb/translations';
import {TravelDetailsMapScreenParams} from '@atb/screen-components/travel-details-map-screen';
import {ServiceJourneyDeparture} from './types';
import {getTripPatternAnalytics, type TripAnalytics} from './utils';
import {usePurchaseSelectionFromTrip} from './use-purchase-selection-from-trip';
import {formatToClock} from '@atb/utils/date';
import {getAnalytics, logEvent} from '@react-native-firebase/analytics';
import React, {Ref, useCallback} from 'react';
import {View} from 'react-native';
import {Trip} from './components/Trip';
import {useRefreshTripQuery} from '@atb/modules/trip-patterns';
import {getPosthogClientGlobal} from '@atb/modules/analytics';
import {useScreenshotAware} from 'react-native-screenshot-aware';
import {useTimeContext} from '@atb/modules/time';
import {useManualRefreshControlProps} from '@atb/utils/use-manual-refresh-props';
import {TravelCardHeaderComponent as TravelCardHeader} from '@atb/screen-components/travel-card';
import {CompositeAccessibilityProvider} from '@atb/modules/composite-accessibility';

export type TripDetailsScreenParams = {
  tripPattern: TripPattern;
};

type Props = TripDetailsScreenParams & {
  onPressDetailsMap: (
    params: TravelDetailsMapScreenParams,
    tripAnalytics: TripAnalytics,
  ) => void;
  onPressBuyTicket: (
    params: Root_PurchaseOverviewScreenParams,
    tripAnalytics: TripAnalytics,
  ) => void;
  onPressQuay: (
    stopPlace: StopPlaceFragment,
    selectedQuayId: string | undefined,
    tripAnalytics: TripAnalytics,
  ) => void;
  onPressDeparture: (
    items: ServiceJourneyDeparture[],
    index: number,
    tripAnalytics: TripAnalytics,
  ) => void;
  focusRef: Ref<any>;
  isFocused: boolean;
};

export const TripDetailsScreenComponent = ({
  tripPattern,
  onPressDetailsMap,
  onPressBuyTicket,
  onPressDeparture,
  onPressQuay,
  focusRef,
  isFocused,
}: Props) => {
  const {t, language} = useTranslation();
  const styles = useStyle();
  const {theme} = useThemeContext();

  const {data, error, isFetching, refetch} = useRefreshTripQuery(
    tripPattern,
    isFocused,
  );

  const updatedTripPattern = data ?? tripPattern;

  const {serverNow} = useTimeContext();
  useTrackScreenshottedTripDetails(updatedTripPattern, serverNow);

  const {fareZones} = useFirestoreConfigurationContext();
  const tripAnalytics = getTripPatternAnalytics(
    updatedTripPattern,
    fareZones,
    serverNow,
  );

  const purchaseSelection = usePurchaseSelectionFromTrip(updatedTripPattern);
  const headerTitle = `${formatToClock(updatedTripPattern.expectedStartTime, language, 'floor')} - ${formatToClock(updatedTripPattern.expectedEndTime, language, 'ceil')}`;

  const refreshControlProps = useManualRefreshControlProps({
    refreshing: isFetching,
    onRefresh: refetch,
  });

  return (
    <View style={styles.container}>
      <FullScreenView
        focusRef={focusRef}
        headerProps={{
          leftButton: {type: 'back'},
          title: headerTitle,
        }}
        refreshControlProps={refreshControlProps}
        contentColor={theme.color.background.neutral[1]}
        headerContent={(focusRef) => (
          <CompositeAccessibilityProvider order={['header']}>
            {(accessibilityProps) => (
              <View
                ref={focusRef}
                style={styles.headerContent}
                {...accessibilityProps}
              >
                <TravelCardHeader
                  tripPattern={updatedTripPattern}
                  size="large"
                />
              </View>
            )}
          </CompositeAccessibilityProvider>
        )}
      >
        {updatedTripPattern && (
          <View style={styles.paddedContainer} testID="tripDetailsContentView">
            <Trip
              tripPattern={updatedTripPattern}
              error={error ?? undefined}
              onPressDetailsMap={(params) =>
                onPressDetailsMap(params, tripAnalytics)
              }
              onPressDeparture={(items, index) =>
                onPressDeparture(items, index, tripAnalytics)
              }
              onPressQuay={(stopPlace, selectedQuayId) =>
                onPressQuay(stopPlace, selectedQuayId, tripAnalytics)
              }
              now={serverNow}
            />
          </View>
        )}
      </FullScreenView>
      {purchaseSelection && (
        <View style={styles.footer}>
          <Button
            surfaceColor="accent"
            expanded={true}
            accessibilityRole="button"
            accessibilityLabel={t(TripDetailsTexts.trip.buyTicket.a11yLabel)}
            accessible={true}
            onPress={() => {
              logEvent(getAnalytics(), 'click_trip_purchase_button');
              onPressBuyTicket(
                {
                  selection: purchaseSelection,
                  mode: 'TravelSearch',
                },
                tripAnalytics,
              );
            }}
            text={t(TripDetailsTexts.trip.buyTicket.text)}
            leftIcon={{svg: Ticket}}
            style={styles.purchaseButtonAccessible}
          />
        </View>
      )}
    </View>
  );
};

function useTrackScreenshottedTripDetails(
  tripPattern: TripPattern,
  now: number,
) {
  const {fareZones} = useFirestoreConfigurationContext();

  const screenshotCallback = useCallback(() => {
    trackScreenshottedTripDetails(tripPattern, fareZones, now);
  }, [tripPattern, fareZones, now]);

  useScreenshotAware(screenshotCallback);
}

function trackScreenshottedTripDetails(
  tripPattern: TripPattern,
  fareZones: FareZone[],
  now: number,
) {
  const posthogClient = getPosthogClientGlobal();
  if (!posthogClient) return;

  posthogClient.capture(
    'TripDetailsScreenshotTaken',
    getTripPatternAnalytics(tripPattern, fareZones, now),
  );
}

const useStyle = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    flex: 1,
    backgroundColor: theme.color.background.neutral[1].background,
  },
  headerContent: {
    marginHorizontal: theme.spacing.medium,
  },
  paddedContainer: {
    padding: theme.spacing.medium,
  },
  purchaseButtonAccessible: {
    marginHorizontal: theme.spacing.medium,
    marginVertical: theme.spacing.xSmall,
  },
  footer: {
    borderTopColor: theme.color.border.primary.background,
    borderTopWidth: theme.border.width.slim,
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
}));
