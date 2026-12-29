import type {TripPatternFragment} from '@atb/api/types/generated/fragments/trips';
import type {OfferSearchLeg} from '@atb/api/types/sales';
import {OfferValidity, type TicketOffer} from '@atb-as/utils';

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

/**
 * Checks that a point-to-point offer is valid from the first to the last
 * transit stop of the trip. Offers without point-to-point validity (zonal or
 * non-geographical) are not checked.
 *
 * A trip may require several tickets per traveller (e.g. one per leg), but the
 * sales service only returns one offer per traveller. Such an offer only
 * covers part of the trip, and should not be sold.
 */
export function doesOfferCoverTrip(
  offer: Pick<TicketOffer, 'route'>,
  legs: TripPatternFragment['legs'],
): boolean {
  if (offer.route.type !== OfferValidity.PointToPoint) return true;

  const transitLegs = legs.filter((leg) => !!leg.serviceJourney);
  const fromStopPlaceId = transitLegs[0]?.fromPlace.quay?.stopPlace?.id;
  const toStopPlaceId =
    transitLegs[transitLegs.length - 1]?.toPlace.quay?.stopPlace?.id;

  return (
    offer.route.from === fromStopPlaceId && offer.route.to === toStopPlaceId
  );
}
