import {OfferValidity} from '@atb-as/utils';
import type {TripPatternFragment} from '@atb/api/types/generated/fragments/trips';
import {doesOfferCoverTrip} from '../utils';

type Leg = TripPatternFragment['legs'][number];

const BODO = 'NSR:StopPlace:49739';
const SANDNESSJOEN = 'NSR:StopPlace:49452';
const BRONNOYSUND = 'NSR:StopPlace:48835';

function transitLeg(from: string, to: string): Leg {
  return {
    serviceJourney: {id: `NOR:ServiceJourney:${from}-${to}`},
    fromPlace: {quay: {stopPlace: {id: from}}},
    toPlace: {quay: {stopPlace: {id: to}}},
  } as unknown as Leg;
}

function footLeg(): Leg {
  return {
    serviceJourney: undefined,
    fromPlace: {quay: undefined},
    toPlace: {quay: undefined},
  } as unknown as Leg;
}

function pointToPointOffer(from: string, to: string) {
  return {route: {type: OfferValidity.PointToPoint, from, to}};
}

describe('doesOfferCoverTrip', () => {
  const twoLegTrip = [
    transitLeg(BODO, SANDNESSJOEN),
    transitLeg(SANDNESSJOEN, BRONNOYSUND),
  ];

  it('returns true when the offer covers the whole trip', () => {
    expect(
      doesOfferCoverTrip(pointToPointOffer(BODO, BRONNOYSUND), twoLegTrip),
    ).toBe(true);
  });

  it('returns false when the offer only covers the last leg', () => {
    expect(
      doesOfferCoverTrip(
        pointToPointOffer(SANDNESSJOEN, BRONNOYSUND),
        twoLegTrip,
      ),
    ).toBe(false);
  });

  it('returns false when the offer only covers the first leg', () => {
    expect(
      doesOfferCoverTrip(pointToPointOffer(BODO, SANDNESSJOEN), twoLegTrip),
    ).toBe(false);
  });

  it('returns true for a single-leg trip covered by the offer', () => {
    expect(
      doesOfferCoverTrip(pointToPointOffer(BODO, SANDNESSJOEN), [
        transitLeg(BODO, SANDNESSJOEN),
      ]),
    ).toBe(true);
  });

  it('ignores foot legs before and after the transit legs', () => {
    expect(
      doesOfferCoverTrip(pointToPointOffer(BODO, BRONNOYSUND), [
        footLeg(),
        ...twoLegTrip,
        footLeg(),
      ]),
    ).toBe(true);
  });

  it('does not check zonal offers', () => {
    expect(
      doesOfferCoverTrip(
        {
          route: {
            type: OfferValidity.Zonal,
            from: 'NOR:FareZone:1',
            to: 'NOR:FareZone:2',
          },
        },
        twoLegTrip,
      ),
    ).toBe(true);
  });

  it('does not check non-geographical offers', () => {
    expect(
      doesOfferCoverTrip(
        {
          route: {
            type: OfferValidity.NonGeographical,
            from: undefined,
            to: undefined,
          },
        },
        twoLegTrip,
      ),
    ).toBe(true);
  });

  it('returns false for a point-to-point offer when the trip has no transit legs', () => {
    expect(
      doesOfferCoverTrip(pointToPointOffer(BODO, BRONNOYSUND), [footLeg()]),
    ).toBe(false);
  });
});
