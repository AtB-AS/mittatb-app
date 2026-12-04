import {useQuery} from '@tanstack/react-query';
import {z} from 'zod';
import {ONE_MINUTE_MS} from '@atb/utils/durations';
import {getServerTime} from '@atb/api/identity';
import {useFeatureTogglesContext} from '../feature-toggles';
import {
  isDeviceTimeOffsetIncorrect,
  isSampleReliable,
  ServerTimeSample,
  toServerTimeSample,
} from './utils';

/** https://github.com/AtB-AS/identity/blob/main/identity-service/src/handlers/identity/mod.rs#L53 */
const TimeResult = z.object({
  timestamp: z.string(),
  timestampMs: z.number(),
});

export type ServerTimeResult = {
  /** The number of milliseconds the server time is ahead of device time. */
  offsetMs: number;
  isDeviceTimeIncorrect: boolean;
};

const fetchServerTimeSample = async (): Promise<ServerTimeSample> => {
  const requestStartMs = Date.now();
  const data = await getServerTime();
  const requestEndMs = Date.now();

  const {timestampMs} = TimeResult.parse(data);
  const sample = toServerTimeSample(timestampMs, requestStartMs, requestEndMs);
  if (!isSampleReliable(sample)) {
    // Throwing makes React Query retry with a new request.
    throw new Error(
      `Unreliable server time sample, round trip was ${sample.roundTripMs} ms`,
    );
  }
  return sample;
};

const fetchServerTime = async (): Promise<ServerTimeResult> => {
  const sample = await fetchServerTimeSample();
  if (!isDeviceTimeOffsetIncorrect(sample.offsetMs)) {
    return {offsetMs: sample.offsetMs, isDeviceTimeIncorrect: false};
  }

  // Confirm with a second sample before concluding that the device time is
  // incorrect, to avoid alerting the user because of a single odd response.
  const confirmation = await fetchServerTimeSample();
  return {
    offsetMs: confirmation.offsetMs,
    isDeviceTimeIncorrect: isDeviceTimeOffsetIncorrect(confirmation.offsetMs),
  };
};

export const useServerTimeQuery = () => {
  const {isServerTimeEnabled} = useFeatureTogglesContext();

  return useQuery({
    queryKey: ['getServerTime'],
    queryFn: fetchServerTime,
    refetchInterval: ONE_MINUTE_MS,
    refetchOnReconnect: true,
    refetchOnWindowFocus: 'always',
    enabled: isServerTimeEnabled,
    // Always return new data, so the effects depending on it rerun on every
    // refetch, even if the offset is unchanged.
    structuralSharing: false,
  });
};
