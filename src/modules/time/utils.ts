import {ONE_MINUTE_MS, ONE_SECOND_MS} from '@atb/utils/durations';

/**
 * Samples with a longer round trip than this are discarded, since the server
 * timestamp could have been created anywhere within the round trip. This also
 * discards samples where the app was suspended during the request.
 */
export const MAX_ROUND_TRIP_MS = 10 * ONE_SECOND_MS;

export const INCORRECT_DEVICE_TIME_THRESHOLD_MS = 10 * ONE_MINUTE_MS;

export type ServerTimeSample = {
  /** The number of milliseconds the server time is ahead of device time. */
  offsetMs: number;
  roundTripMs: number;
};

/**
 * Creates a server time sample, comparing the server timestamp with the
 * midpoint of the request. The offset error is at most half the round trip.
 */
export const toServerTimeSample = (
  serverTimeMs: number,
  requestStartMs: number,
  requestEndMs: number,
): ServerTimeSample => ({
  offsetMs: serverTimeMs - (requestStartMs + requestEndMs) / 2,
  roundTripMs: requestEndMs - requestStartMs,
});

/**
 * A negative round trip means the device clock was changed during the
 * request, so the sample can't be trusted.
 */
export const isSampleReliable = (sample: ServerTimeSample) =>
  sample.roundTripMs >= 0 && sample.roundTripMs <= MAX_ROUND_TRIP_MS;

export const isDeviceTimeOffsetIncorrect = (offsetMs: number) =>
  Math.abs(offsetMs) > INCORRECT_DEVICE_TIME_THRESHOLD_MS;
