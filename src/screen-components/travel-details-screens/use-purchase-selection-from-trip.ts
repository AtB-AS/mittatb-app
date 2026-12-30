import {StopPlaceFragment} from '@atb/api/types/generated/fragments/stop-places';
import {Leg, Place, TripPattern} from '@atb/api/types/trips';
import {hasLegsWeCantSellTicketsFor} from '@atb/modules/operator-config';
import {
  FareProductTypeConfig,
  FareZone,
  useFirestoreConfigurationContext,
} from '@atb/modules/configuration';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {FareZoneWithMetadata} from '@atb/modules/fare-zones-selector';
import {
  canSellCollabTicket,
  getNonFreeLegs,
  getTicketInfoForExpressBoatBookingTrip,
} from './utils';
import {secondsBetween} from '@atb/utils/date';
import {addMinutes, formatISO, hoursToSeconds, parseISO} from 'date-fns';
import {useHarbors} from '@atb/modules/harbors';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {
  type PurchaseSelectionType,
  usePurchaseSelectionBuilder,
} from '@atb/modules/purchase-selection';
import {useDefinedDistanceQuery} from '@atb/queries/use-defined-distance-query';

type TripPurchaseSelection = {
  selection: PurchaseSelectionType;
  /** The harbors the ticket is valid between. Only set for boat trips. */
  harbors?: {from: StopPlaceFragment; to: StopPlaceFragment};
};

/**
 * Get the purchase selection for the ticket needed for the given trip, or
 * undefined if we can't sell a ticket for it.
 *
 * When the harbor distances API is enabled, boat tickets are only sold if there
 * is a defined distance between the harbors. Undefined is returned until this is
 * confirmed, so also while loading and on error.
 */
export function usePurchaseSelectionFromTrip(
  tripPattern: TripPattern,
): PurchaseSelectionType | undefined {
  const {isHarborDistancesApiEnabled} = useFeatureTogglesContext();
  const {selection, harbors} = useTripPurchaseSelection(tripPattern) ?? {};

  const harborsToCheck = isHarborDistancesApiEnabled ? harbors : undefined;
  const {data, isSuccess} = useDefinedDistanceQuery(
    harborsToCheck?.from.id,
    harborsToCheck?.to.id,
  );

  if (harborsToCheck && !(isSuccess && data.isDefined)) return;

  return selection;
}

function useTripPurchaseSelection(
  tripPattern: TripPattern,
): TripPurchaseSelection | undefined {
  const {enable_ticketing} = useRemoteConfigContext();
  const {
    isFromTravelSearchToTicketEnabled,
    isFromTravelSearchToTicketBoatEnabled,
    isHarborDistancesApiEnabled,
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
    const {selection} = purchaseSelectionBuilder
      .forType(ticketInfoForBus.fareProductTypeConfig.type)
      .fromZone(ticketInfoForBus.fromPlace)
      .toZone(ticketInfoForBus.toPlace)
      .date(ticketInfoForBus.ticketStartTime)
      .build();
    return {selection};
  }

  if (!isFromTravelSearchToTicketBoatEnabled) {
    // Boat ticket is disabled, avoid returning any ticket info
    return;
  }

  if (nonFreeLegs.length > 1 && !isHarborDistancesApiEnabled) {
    // Boat trips with transfers are only supported when we can check that there
    // is a defined distance for the whole trip, as only one offer per traveller
    // is returned from the offer search.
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
    const {selection} = purchaseSelectionBuilder
      .forType(ticketInfoForExpressBoatBookingTrip.fareProductTypeConfig.type)
      .fromStopPlace(ticketInfoForExpressBoatBookingTrip.fromPlace)
      .toStopPlace(ticketInfoForExpressBoatBookingTrip.toPlace)
      .legs(ticketInfoForExpressBoatBookingTrip.legs)
      .date(ticketInfoForExpressBoatBookingTrip.ticketStartTime)
      .build();
    return {
      selection,
      harbors: {
        from: ticketInfoForExpressBoatBookingTrip.fromPlace,
        to: ticketInfoForExpressBoatBookingTrip.toPlace,
      },
    };
  }

  const ticketInfoForBoat = getTicketInfoForBoat(
    tripPattern,
    nonFreeLegs,
    fareProductTypeConfigs,
    harbors,
    ticketStartTime,
  );
  if (ticketInfoForBoat) {
    const {selection} = purchaseSelectionBuilder
      .forType(ticketInfoForBoat.fareProductTypeConfig.type)
      .fromStopPlace(ticketInfoForBoat.fromPlace)
      .toStopPlace(ticketInfoForBoat.toPlace)
      .date(ticketInfoForBoat.ticketStartTime)
      .build();
    return {
      selection,
      harbors: {
        from: ticketInfoForBoat.fromPlace,
        to: ticketInfoForBoat.toPlace,
      },
    };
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
