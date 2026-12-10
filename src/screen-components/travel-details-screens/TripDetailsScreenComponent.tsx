import {StopPlaceFragment} from '@atb/api/types/generated/fragments/stop-places';
import {Leg, Place, TripPattern} from '@atb/api/types/trips';
import {Ticket} from '@atb/assets/svg/mono-icons/ticketing';
import {Button} from '@atb/components/button';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {
  SEAT_TAG_LIMIT,
  type TripBookingStatus,
  useTripBookingStatus,
} from '@atb/modules/booking';
import {FullScreenView} from '@atb/components/screen-view';
import {hasLegsWeCantSellTicketsFor} from '@atb/modules/operator-config';
import {
  FareProductTypeConfig,
  FareZone,
  useFirestoreConfigurationContext,
} from '@atb/modules/configuration';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
// eslint-disable-next-line no-restricted-imports
import {Root_PurchaseOverviewScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen';
import {FareZoneWithMetadata} from '@atb/modules/fare-zones-selector';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {
  TicketingTexts,
  TranslateFunction,
  TripDetailsTexts,
  useTranslation,
} from '@atb/translations';
import {TravelDetailsMapScreenParams} from '@atb/screen-components/travel-details-map-screen';
import {ServiceJourneyDeparture} from './types';
import {
  canSellCollabTicket,
  getNonFreeLegs,
  getTicketInfoForExpressBoatBookingTrip,
  getTripPatternAnalytics,
  type TripAnalytics,
} from './utils';
import {formatToClock, secondsBetween} from '@atb/utils/date';
import {getAnalytics, logEvent} from '@react-native-firebase/analytics';
import {addMinutes, formatISO, hoursToSeconds, parseISO} from 'date-fns';
import React, {Ref, useCallback} from 'react';
import {View} from 'react-native';
import {Trip} from './components/Trip';
import {useHarbors} from '@atb/modules/harbors';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {
  type PurchaseSelectionType,
  usePurchaseSelectionBuilder,
} from '@atb/modules/purchase-selection';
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
  // Only set for trips with preselected legs (express boat booking trips)
  const {
    status: bookingStatus,
    refetch: refetchBookingStatus,
    isFetching: isFetchingBookingStatus,
  } = useTripBookingStatus(purchaseSelection);
  // Cancelled departures get no purchase footer for now, how to display
  // them is handled separately
  const isCancelled = bookingStatus?.type === 'cancelled';
  const isUnavailable =
    bookingStatus?.type === 'sold_out' || bookingStatus?.type === 'closed';
  const availableSeatsByServiceJourneyId = getAvailableSeatsByServiceJourneyId(
    bookingStatus,
    purchaseSelection?.legs ?? [],
  );
  const headerTitle = `${formatToClock(updatedTripPattern.expectedStartTime, language, 'floor')} - ${formatToClock(updatedTripPattern.expectedEndTime, language, 'ceil')}`;

  const refreshControlProps = useManualRefreshControlProps({
    refreshing: isFetching || isFetchingBookingStatus,
    onRefresh: () => {
      refetch();
      refetchBookingStatus();
    },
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
              availableSeatsByServiceJourneyId={
                availableSeatsByServiceJourneyId
              }
            />
          </View>
        )}
      </FullScreenView>
      {purchaseSelection && !isCancelled && (
        <View style={styles.footer}>
          {isUnavailable ? (
            <MessageInfoBox
              type={bookingStatus.type === 'closed' ? 'warning' : 'error'}
              message={getUnavailableMessage(bookingStatus.type, t)}
              style={styles.unavailableMessage}
            />
          ) : (
            <Button
              surfaceColor="accent"
              expanded={true}
              accessibilityRole="button"
              accessibilityLabel={t(TripDetailsTexts.trip.buyTicket.a11yLabel)}
              accessible={true}
              loading={bookingStatus?.type === 'loading'}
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
          )}
        </View>
      )}
    </View>
  );
};

function usePurchaseSelectionFromTrip(
  tripPattern: TripPattern,
): PurchaseSelectionType | undefined {
  const {enable_ticketing} = useRemoteConfigContext();
  const {
    isFromTravelSearchToTicketEnabled,
    isFromTravelSearchToTicketBoatEnabled,
  } = useFeatureTogglesContext();
  const purchaseSelectionBuilder = usePurchaseSelectionBuilder();
  const {fareProductTypeConfigs} = useFirestoreConfigurationContext();
  const {fareZones} = useFirestoreConfigurationContext();
  const {data: harbors} = useHarbors();

  const hasTooLongWaitTime = totalWaitTimeIsMoreThanAnHour(tripPattern.legs);

  if (
    !enable_ticketing ||
    !isFromTravelSearchToTicketEnabled ||
    hasTooLongWaitTime
  )
    return;

  const nonFreeLegs = getNonFreeLegs(tripPattern.legs);

  if (!nonFreeLegs.length) {
    // Non-transit route, so no tickets needed.
    return;
  }

  const ticketStartTime = calculateTicketStartTime(nonFreeLegs);

  const ticketInfoForBus = getTicketInfoForBus(
    tripPattern,
    nonFreeLegs,
    fareProductTypeConfigs,
    fareZones,
    ticketStartTime,
  );
  if (ticketInfoForBus) {
    return purchaseSelectionBuilder
      .forType(ticketInfoForBus.fareProductTypeConfig.type)
      .fromZone(ticketInfoForBus.fromPlace)
      .toZone(ticketInfoForBus.toPlace)
      .date(ticketInfoForBus.ticketStartTime)
      .build().selection;
  }

  if (!isFromTravelSearchToTicketBoatEnabled) {
    // Boat ticket is disabled, avoid returning any ticket info
    return;
  }

  if (nonFreeLegs.length > 1) {
    // Boat trips with transfers are not supported yet, as only one offer per
    // traveller is returned from the offer search.
    return;
  }

  const ticketInfoForExpressBoatBookingTrip =
    getTicketInfoForExpressBoatBookingTrip(
      nonFreeLegs,
      fareProductTypeConfigs,
      harbors,
      ticketStartTime,
    );
  if (ticketInfoForExpressBoatBookingTrip) {
    return purchaseSelectionBuilder
      .forType(ticketInfoForExpressBoatBookingTrip.fareProductTypeConfig.type)
      .fromStopPlace(ticketInfoForExpressBoatBookingTrip.fromPlace)
      .toStopPlace(ticketInfoForExpressBoatBookingTrip.toPlace)
      .legs(ticketInfoForExpressBoatBookingTrip.legs)
      .date(ticketInfoForExpressBoatBookingTrip.ticketStartTime)
      .build().selection;
  }

  const ticketInfoForBoat = getTicketInfoForBoat(
    tripPattern,
    nonFreeLegs,
    fareProductTypeConfigs,
    harbors,
    ticketStartTime,
  );
  if (ticketInfoForBoat) {
    return purchaseSelectionBuilder
      .forType(ticketInfoForBoat.fareProductTypeConfig.type)
      .fromStopPlace(ticketInfoForBoat.fromPlace)
      .toStopPlace(ticketInfoForBoat.toPlace)
      .date(ticketInfoForBoat.ticketStartTime)
      .build().selection;
  }
}

/**
 * The offer search is made for the whole trip, so the seats left apply to all
 * of its booked legs. Only set when low enough to be shown.
 */
function getAvailableSeatsByServiceJourneyId(
  bookingStatus: TripBookingStatus | undefined,
  legs: Leg[],
): Record<string, number> | undefined {
  if (
    bookingStatus?.type !== 'available' ||
    bookingStatus.availableSeats === undefined ||
    bookingStatus.availableSeats > SEAT_TAG_LIMIT
  ) {
    return undefined;
  }
  const availableSeats = bookingStatus.availableSeats;
  return Object.fromEntries(
    legs
      .map((leg) => leg.serviceJourney?.id)
      .filter((id): id is string => !!id)
      .map((id) => [id, availableSeats]),
  );
}

function getUnavailableMessage(
  type: 'sold_out' | 'closed',
  t: TranslateFunction,
) {
  switch (type) {
    case 'sold_out':
      return t(TicketingTexts.booking.soldOut);
    case 'closed':
      return t(TicketingTexts.booking.closed);
  }
}

function calculateTicketStartTime(legs: Leg[]) {
  if (!legs[0]) return undefined;
  const tripStartWithBuffer = addMinutes(parseISO(legs[0].aimedStartTime), -5);
  return tripStartWithBuffer.getTime() <= Date.now()
    ? undefined
    : formatISO(tripStartWithBuffer);
}

type TicketInfoForBus = {
  fromPlace: FareZoneWithMetadata;
  toPlace: FareZoneWithMetadata;
  ticketStartTime: string | undefined;
  fareProductTypeConfig: FareProductTypeConfig;
};

function getTicketInfoForBus(
  tripPattern: TripPattern,
  nonFreeLegs: Leg[],
  fareProductTypeConfigs: FareProductTypeConfig[],
  fareZones: FareZone[],
  ticketStartTime?: string,
): TicketInfoForBus | undefined {
  const canSellCollab = canSellCollabTicket(tripPattern);
  const hasOnlyValidBusLegs = !hasLegsWeCantSellTicketsFor(tripPattern, [
    'cityTram',
    'expressBus',
    'localBus',
    'localTram',
    'regionalBus',
    'shuttleBus',
  ]);

  if (!hasOnlyValidBusLegs && !canSellCollab) return;

  const fromFareZone = getFareZoneWithMetadata(
    nonFreeLegs[0].fromPlace,
    fareZones,
  );
  const toFareZone = getFareZoneWithMetadata(
    nonFreeLegs[nonFreeLegs.length - 1].toPlace,
    fareZones,
  );

  if (!fromFareZone || !toFareZone) return;

  const fareProductTypeConfig = fareProductTypeConfigs.find(
    (config) => config.type === 'single',
  );
  if (!fareProductTypeConfig) return;

  return {
    fromPlace: fromFareZone,
    toPlace: toFareZone,
    ticketStartTime,
    fareProductTypeConfig,
  };
}

type TicketInfoForBoat = {
  fromPlace: StopPlaceFragment;
  toPlace: StopPlaceFragment;
  ticketStartTime: string | undefined;
  fareProductTypeConfig: FareProductTypeConfig;
};

function getTicketInfoForBoat(
  tripPattern: TripPattern,
  nonHumanLegs: Leg[],
  fareProductTypeConfigs: FareProductTypeConfig[],
  harbors: StopPlaceFragment[],
  ticketStartTime?: string,
): TicketInfoForBoat | undefined {
  const hasOnlyValidBoatLegs = !hasLegsWeCantSellTicketsFor(tripPattern, [
    'highSpeedPassengerService',
    'highSpeedVehicleService',
  ]);

  if (!hasOnlyValidBoatLegs) return;

  const fromHarbor = harbors.find(
    (harbor) => harbor.id === nonHumanLegs[0]?.fromPlace.quay?.stopPlace?.id,
  );
  const toHarbor = harbors.find(
    (harbor) =>
      harbor.id ===
      nonHumanLegs[nonHumanLegs.length - 1]?.toPlace.quay?.stopPlace?.id,
  );

  if (!fromHarbor || !toHarbor) return;

  const fareProductTypeConfig = fareProductTypeConfigs.find(
    (config) => config.type === 'boat-single',
  );
  if (!fareProductTypeConfig) return;

  return {
    fromPlace: fromHarbor,
    toPlace: toHarbor,
    ticketStartTime,
    fareProductTypeConfig,
  };
}

function getFareZoneWithMetadata(place: Place, fareZones: FareZone[]) {
  const firstFareZoneWeSellTicketFor = getFirstFareZoneWeSellTicketFor(
    fareZones,
    place.quay?.tariffZones,
  );

  if (!firstFareZoneWeSellTicketFor) return;

  const fareZoneWithMetadata: FareZoneWithMetadata = {
    resultType: 'zone',
    venueName: place.name,
    ...firstFareZoneWeSellTicketFor,
  };

  return fareZoneWithMetadata;
}

function totalWaitTimeIsMoreThanAnHour(legs: Leg[]) {
  return (
    legs.reduce(
      (sum, leg, currentIndex) =>
        sum + getWaitTime(leg, legs[currentIndex + 1]),
      0,
    ) >= hoursToSeconds(1)
  );
}

function getWaitTime(leg: Leg, nextLeg: Leg) {
  return nextLeg
    ? secondsBetween(leg.expectedEndTime, nextLeg.expectedStartTime)
    : 0;
}

function getFirstFareZoneWeSellTicketFor(
  fareZones: FareZone[],
  tripFareZones?: {id: string; name?: string}[],
): FareZone | undefined {
  if (!tripFareZones) return;

  // match fare zone to zones in reference data to find zones we sell tickets for
  const matchingZones = fareZones.filter((referenceFareZone) =>
    tripFareZones.find((z2) => referenceFareZone.id === z2.id),
  );

  if (!matchingZones[0]) return;

  return matchingZones[0];
}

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
  unavailableMessage: {
    marginHorizontal: theme.spacing.medium,
    marginVertical: theme.spacing.small,
  },
  footer: {
    borderTopColor: theme.color.border.primary.background,
    borderTopWidth: theme.border.width.slim,
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
}));
