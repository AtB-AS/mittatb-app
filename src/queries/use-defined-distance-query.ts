import {skipToken, useQuery} from '@tanstack/react-query';
import {getDefinedStopPlaceDistance} from '@atb/api/bff/stop-places';
import {ONE_HOUR_MS} from '@atb/utils/durations';

/** Does not fetch until both harbor IDs are given. */
export const useDefinedDistanceQuery = (
  fromHarborId?: string,
  toHarborId?: string,
) =>
  useQuery({
    queryKey: ['definedDistance', {fromHarborId, toHarborId}],
    queryFn:
      fromHarborId && toHarborId
        ? () => getDefinedStopPlaceDistance(fromHarborId, toHarborId)
        : skipToken,
    staleTime: ONE_HOUR_MS,
    gcTime: ONE_HOUR_MS,
  });
