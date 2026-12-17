import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import type {Leg, TripPatternWithBooking} from '@atb/api/types/trips';
import type {OfferFromLegsResponse, OfferSearchLeg} from '@atb/api/types/sales';
import type {TripPatternFragment} from '@atb/api/types/generated/fragments/trips';
import type {TripBookingStatus} from './types';
import {isBefore, isEqualOrAfter} from '@atb/utils/date';
import {endOfDay, subSeconds} from 'date-fns';

export function isValidSelection(selection: PurchaseSelectionType) {
  return !!selection.stopPlaces?.from && !!selection.stopPlaces?.to;
}

export function tripPatternAvailabilityFilter(
  tp: TripPatternWithBooking,
): boolean {
  return (
    tp.booking.availability !== 'unknown' &&
    tp.booking.availability !== 'booking_not_supported'
  );
}

/**
 * Returns true for trip patterns with expected departure on or after the
 * given travelDate (minus an optional grace period) and before the end of
 * that same day.
 *
 * @param gracePeriodSeconds - Number of seconds before travelDate to still
 *   include. For example, 600 allows trips that departed up to 10 minutes
 *   before travelDate.
 */
export function tripPatternDisplayTimeFilter(
  tp: TripPatternWithBooking,
  travelDate: string,
  gracePeriodSeconds: number = 0,
): boolean {
  const earliestTime = subSeconds(new Date(travelDate), gracePeriodSeconds);
  const isAfterSearchTime = isEqualOrAfter(tp.expectedStartTime, earliestTime);
  const isBeforeEndOfDay = isBefore(tp.expectedStartTime, endOfDay(travelDate));
  return isAfterSearchTime && isBeforeEndOfDay;
}

/**
 * Show the number of available seats when it is at or below this limit.
 */
export const SEAT_TAG_LIMIT = 15;

export function hasCancelledLeg(legs: Leg[]): boolean {
  return legs.some((leg) => !!leg.fromEstimatedCall?.cancellation);
}

export function hasDeparted(legs: Leg[], now: number): boolean {
  const firstLeg = legs[0];
  if (!firstLeg) return false;
  return new Date(firstLeg.expectedStartTime).getTime() <= now;
}

/**
 * Maps the offers from an offer search on a trip's legs to a booking status,
 * following the same rules as the booking availability in the BFF.
 */
export function mapOffersToTripBookingStatus(
  offers: OfferFromLegsResponse['offers'],
  travellerCount: number,
): TripBookingStatus {
  // No offer means ticket sale is closed
  if (!offers.length) return {type: 'closed'};

  const availableCounts = offers
    .map((offer) => offer.available)
    .filter((available): available is number => available !== undefined);
  // Booking is not supported for the offer, so availability is unknown
  if (!availableCounts.length) return {type: 'unknown'};

  const availableSeats = Math.min(...availableCounts);
  if (availableSeats < travellerCount) return {type: 'sold_out'};
  return {type: 'available', availableSeats};
}

/**
 * Maps an error from an offer search on a trip's legs to a booking status.
 */
export function mapOfferErrorToTripBookingStatus(
  error: unknown,
): TripBookingStatus {
  const kind = (error as {kind?: string} | undefined)?.kind;
  switch (kind) {
    case 'NO_AVAILABLE_OFFERS_DUE_TO_BEING_SOLD_OUT':
      return {type: 'sold_out'};
    case 'NO_AVAILABLE_OFFERS_DUE_TO_PURCHASE_WINDOW_BEING_CLOSED':
      return {type: 'closed'};
    default:
      return {type: 'unknown'};
  }
}

export function mapToOfferSearchLegs(
  legs: TripPatternFragment['legs'],
): OfferSearchLeg[] {
  return legs.map((l) => ({
    fromStopPlaceId: l.fromPlace.quay?.stopPlace?.id ?? '',
    toStopPlaceId: l.toPlace.quay?.stopPlace?.id ?? '',
    mode: l.mode,
    serviceJourneyId: l.serviceJourney?.id ?? '',
    travelDate: l.expectedStartTime.split('T')[0] as string,
  }));
}
