import type {Leg} from '@atb/api/types/trips';
import type {OfferFromLegsResponse} from '@atb/api/types/sales';
import {
  hasCancelledLeg,
  hasDeparted,
  mapOfferErrorToTripBookingStatus,
  mapOffersToTripBookingStatus,
} from '../utils';

type Offer = OfferFromLegsResponse['offers'][number];
const offer = (available: number | undefined) => ({available}) as Offer;
const leg = (cancellation?: boolean) =>
  ({
    fromEstimatedCall: cancellation === undefined ? undefined : {cancellation},
  }) as Leg;

describe('hasCancelledLeg', () => {
  it('returns false when no leg is cancelled', () => {
    expect(hasCancelledLeg([leg(false), leg()])).toBe(false);
  });

  it('returns true when any leg is cancelled', () => {
    expect(hasCancelledLeg([leg(false), leg(true)])).toBe(true);
  });

  it('returns false for no legs', () => {
    expect(hasCancelledLeg([])).toBe(false);
  });
});

describe('hasDeparted', () => {
  const now = new Date('2026-12-10T12:00:00Z').getTime();
  const legAt = (expectedStartTime: string) => ({expectedStartTime}) as Leg;

  it('returns false when the first leg has not departed', () => {
    expect(hasDeparted([legAt('2026-12-10T12:05:00Z')], now)).toBe(false);
  });

  it('returns true when the first leg has departed', () => {
    expect(
      hasDeparted(
        [legAt('2026-12-10T11:55:00Z'), legAt('2026-12-10T12:30:00Z')],
        now,
      ),
    ).toBe(true);
  });

  it('returns false for no legs', () => {
    expect(hasDeparted([], now)).toBe(false);
  });
});

describe('mapOffersToTripBookingStatus', () => {
  it('is closed when there are no offers', () => {
    expect(mapOffersToTripBookingStatus([], 1)).toEqual({type: 'closed'});
  });

  it('is unknown when no offer has availability', () => {
    expect(mapOffersToTripBookingStatus([offer(undefined)], 1)).toEqual({
      type: 'unknown',
    });
  });

  it('is sold out when fewer seats than travellers are available', () => {
    expect(mapOffersToTripBookingStatus([offer(2)], 3)).toEqual({
      type: 'sold_out',
    });
  });

  it('is available with the number of seats', () => {
    expect(mapOffersToTripBookingStatus([offer(3)], 3)).toEqual({
      type: 'available',
      availableSeats: 3,
    });
  });

  it('uses the lowest availability across offers', () => {
    expect(
      mapOffersToTripBookingStatus([offer(40), offer(undefined), offer(5)], 1),
    ).toEqual({type: 'available', availableSeats: 5});
  });
});

describe('mapOfferErrorToTripBookingStatus', () => {
  it('maps sold out errors', () => {
    expect(
      mapOfferErrorToTripBookingStatus({
        kind: 'NO_AVAILABLE_OFFERS_DUE_TO_BEING_SOLD_OUT',
      }),
    ).toEqual({type: 'sold_out'});
  });

  it('maps closed purchase window errors', () => {
    expect(
      mapOfferErrorToTripBookingStatus({
        kind: 'NO_AVAILABLE_OFFERS_DUE_TO_PURCHASE_WINDOW_BEING_CLOSED',
      }),
    ).toEqual({type: 'closed'});
  });

  it('maps other errors to unknown', () => {
    expect(mapOfferErrorToTripBookingStatus({kind: 'UNKNOWN'})).toEqual({
      type: 'unknown',
    });
    expect(mapOfferErrorToTripBookingStatus(new Error('Network'))).toEqual({
      type: 'unknown',
    });
    expect(mapOfferErrorToTripBookingStatus(undefined)).toEqual({
      type: 'unknown',
    });
  });
});
