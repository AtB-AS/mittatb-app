import {Leg} from '@atb/api/types/trips';
import {
  Mode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';
import {hasCancelledExpressBoatLeg} from '../utils';

const makeLeg = (opts?: {
  submode?: TransportSubmode;
  fromCancelled?: boolean;
  toCancelled?: boolean;
  intermediateCancelled?: boolean;
}): Leg =>
  ({
    mode: Mode.Water,
    transportSubmode:
      opts?.submode ?? TransportSubmode.HighSpeedPassengerService,
    fromEstimatedCall: {cancellation: opts?.fromCancelled ?? false},
    toEstimatedCall: {cancellation: opts?.toCancelled ?? false},
    serviceJourneyEstimatedCalls: [
      {cancellation: opts?.fromCancelled ?? false},
      {cancellation: opts?.intermediateCancelled ?? false},
      {cancellation: opts?.toCancelled ?? false},
    ],
  }) as unknown as Leg;

const footLeg = {mode: Mode.Foot} as unknown as Leg;

describe('hasCancelledExpressBoatLeg', () => {
  it('returns false when no stops are cancelled', () => {
    expect(hasCancelledExpressBoatLeg([makeLeg()])).toBe(false);
  });

  it('returns false when only a stop along the way is cancelled', () => {
    // E.g. Tromsø - Harstad when Engenes is cancelled
    expect(
      hasCancelledExpressBoatLeg([makeLeg({intermediateCancelled: true})]),
    ).toBe(false);
  });

  it('returns true when the arrival stop is cancelled', () => {
    // E.g. Tromsø - Engenes when Engenes is cancelled
    expect(hasCancelledExpressBoatLeg([makeLeg({toCancelled: true})])).toBe(
      true,
    );
  });

  it('returns true when the boarding stop is cancelled', () => {
    // E.g. Engenes - Harstad when Engenes is cancelled
    expect(hasCancelledExpressBoatLeg([makeLeg({fromCancelled: true})])).toBe(
      true,
    );
  });

  it('returns true when the whole departure is cancelled', () => {
    expect(
      hasCancelledExpressBoatLeg([
        makeLeg({
          fromCancelled: true,
          intermediateCancelled: true,
          toCancelled: true,
        }),
      ]),
    ).toBe(true);
  });

  it('returns true when one of several boat legs is cancelled', () => {
    expect(
      hasCancelledExpressBoatLeg([
        footLeg,
        makeLeg(),
        makeLeg({
          submode: TransportSubmode.HighSpeedVehicleService,
          fromCancelled: true,
        }),
      ]),
    ).toBe(true);
  });

  it('returns false for a cancelled bus leg', () => {
    expect(
      hasCancelledExpressBoatLeg([
        makeLeg({submode: TransportSubmode.LocalBus, fromCancelled: true}),
      ]),
    ).toBe(false);
  });

  it('returns false when there are no boat legs', () => {
    expect(hasCancelledExpressBoatLeg([footLeg])).toBe(false);
    expect(hasCancelledExpressBoatLeg([])).toBe(false);
  });
});
