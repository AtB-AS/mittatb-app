import {useQuery} from '@tanstack/react-query';
import {searchTripPatternOffers} from '@atb/api/sales';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import {useProductAlternatives} from '@atb/modules/ticketing';
import {
  type DebugTripBookingStatus,
  usePreferencesContext,
} from '@atb/modules/preferences';
import type {TripBookingStatus} from './types';
import {
  hasCancelledLeg,
  hasDeparted,
  mapToOfferSearchLegs,
  mapOfferErrorToTripBookingStatus,
  mapOffersToTripBookingStatus,
} from './utils';
import {ONE_SECOND_MS} from '@atb/utils/durations';
import {useTimeContext} from '@atb/modules/time';

// Don't keep the buy button loading for too long. A timeout gives the
// unknown status, so the user can still go on to the purchase flow.
const OFFER_SEARCH_TIMEOUT_MS = 10 * ONE_SECOND_MS;

/**
 * Gets the booking status of the trip in a purchase selection with
 * preselected legs (e.g. an express boat booking trip from travel search),
 * by searching for offers on exactly those legs. This is the same search the
 * purchase overview does next. This is because purchasing from trip detail
 * screen skips the trip selection, the user don't get the booking status
 * if we don't show them on the trip detail screen.
 *
 * The status is undefined when the selection has no preselected legs, or the
 * trip has departed. The offer search can't tell a sale that has ended from
 * one that hasn't opened yet, so a departed trip would wrongly show as not
 * opened yet.
 */
export function useTripBookingStatus(
  selection: PurchaseSelectionType | undefined,
): {
  status: TripBookingStatus | undefined;
  refetch: () => void;
  isFetching: boolean;
} {
  const productAlternatives = useProductAlternatives(selection);
  const {
    preferences: {debugTripBookingStatus},
  } = usePreferencesContext();

  const {serverNow} = useTimeContext();
  const selectionLegs = selection?.legs ?? [];
  const legs = hasDeparted(selectionLegs, serverNow) ? [] : selectionLegs;
  const isCancelled = hasCancelledLeg(legs);
  const travellers =
    selection?.userProfilesWithCount
      .filter((u) => u.count)
      .map((u) => ({
        id: u.userTypeString,
        userType: u.userTypeString,
        count: u.count,
      })) ?? [];
  const travellerCount = travellers.reduce((sum, t) => sum + t.count, 0);
  const offerSearchLegs = mapToOfferSearchLegs(legs);
  const productIds = productAlternatives.map((p) => p.id);

  const isEnabled =
    !!legs.length &&
    !isCancelled &&
    travellerCount > 0 &&
    !debugTripBookingStatus;

  const {data, error, isLoading, isFetching, refetch} = useQuery({
    queryKey: ['tripBookingStatus', offerSearchLegs, travellers, productIds],
    queryFn: () =>
      searchTripPatternOffers(
        {
          isOnBehalfOf: false,
          travellers,
          products: productIds,
          supplementProducts: [],
          legs: offerSearchLegs,
        },
        {timeout: OFFER_SEARCH_TIMEOUT_MS},
      ),
    enabled: isEnabled,
    // Sold out and closed come back as errors, so retrying doesn't help. On
    // other errors the purchase flow handles it.
    retry: false,
  });

  const getStatus = (): TripBookingStatus | undefined => {
    if (!legs.length) return undefined;
    if (debugTripBookingStatus) {
      return mapDebugTripBookingStatus(debugTripBookingStatus);
    }
    if (isCancelled) return {type: 'cancelled'};
    if (!travellerCount) return {type: 'unknown'};
    if (isLoading) return {type: 'loading'};
    if (error) return mapOfferErrorToTripBookingStatus(error);
    if (data) return mapOffersToTripBookingStatus(data.offers, travellerCount);
    return {type: 'unknown'};
  };

  return {
    status: getStatus(),
    // refetch ignores `enabled`, so only refetch when the search should run
    refetch: () => {
      if (isEnabled) refetch();
    },
    isFetching: isEnabled && isFetching,
  };
}

const DEBUG_FEW_SEATS = 3;

function mapDebugTripBookingStatus(
  status: DebugTripBookingStatus,
): TripBookingStatus {
  if (status === 'few_seats') {
    return {type: 'available', availableSeats: DEBUG_FEW_SEATS};
  }
  return {type: status};
}
