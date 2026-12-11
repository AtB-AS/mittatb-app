import {
  INCORRECT_DEVICE_TIME_THRESHOLD_MS,
  MAX_ROUND_TRIP_MS,
  isDeviceTimeOffsetIncorrect,
  isSampleReliable,
  toServerTimeSample,
} from '../utils';

describe('toServerTimeSample', () => {
  it('compares the server time with the midpoint of the request', () => {
    expect(toServerTimeSample(1_500, 1_000, 2_000)).toEqual({
      offsetMs: 0,
      roundTripMs: 1_000,
    });
  });

  it('gives a positive offset when the server is ahead of the device', () => {
    expect(toServerTimeSample(5_000, 1_000, 1_200).offsetMs).toBe(3_900);
  });

  it('gives a negative offset when the server is behind the device', () => {
    expect(toServerTimeSample(1_000, 5_000, 5_200).offsetMs).toBe(-4_100);
  });
});

describe('isSampleReliable', () => {
  it('accepts round trips up to the max', () => {
    expect(isSampleReliable({offsetMs: 0, roundTripMs: 0})).toBe(true);
    expect(
      isSampleReliable({offsetMs: 0, roundTripMs: MAX_ROUND_TRIP_MS}),
    ).toBe(true);
  });

  it('rejects round trips longer than the max', () => {
    expect(
      isSampleReliable({offsetMs: 0, roundTripMs: MAX_ROUND_TRIP_MS + 1}),
    ).toBe(false);
  });

  it('rejects negative round trips', () => {
    expect(isSampleReliable({offsetMs: 0, roundTripMs: -1})).toBe(false);
  });
});

describe('isDeviceTimeOffsetIncorrect', () => {
  it('accepts offsets up to the threshold in both directions', () => {
    expect(isDeviceTimeOffsetIncorrect(0)).toBe(false);
    expect(
      isDeviceTimeOffsetIncorrect(INCORRECT_DEVICE_TIME_THRESHOLD_MS),
    ).toBe(false);
    expect(
      isDeviceTimeOffsetIncorrect(-INCORRECT_DEVICE_TIME_THRESHOLD_MS),
    ).toBe(false);
  });

  it('flags offsets beyond the threshold in both directions', () => {
    expect(
      isDeviceTimeOffsetIncorrect(INCORRECT_DEVICE_TIME_THRESHOLD_MS + 1),
    ).toBe(true);
    expect(
      isDeviceTimeOffsetIncorrect(-INCORRECT_DEVICE_TIME_THRESHOLD_MS - 1),
    ).toBe(true);
  });
});
