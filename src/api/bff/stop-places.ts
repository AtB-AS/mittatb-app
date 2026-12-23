import {client} from '@atb/api/index';
import {stringifyUrl} from '@atb/api/utils';
import qs from 'query-string';
import {AxiosRequestConfig} from 'axios';
import {AUTHORITY} from '@env';
import {
  TransportMode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';
import {StopPlaceFragment} from '@atb/api/types/generated/fragments/stop-places';

export const getStopPlacesByMode = async (
  transportModes: TransportMode[],
  transportSubmodes?: TransportSubmode[],
  opts?: AxiosRequestConfig,
): Promise<StopPlaceFragment[]> => {
  const url = '/bff/v2/stop-places/mode';
  const query = qs.stringify({
    authorities: AUTHORITY,
    transportModes,
    transportSubmodes,
  });
  const result = await client.get<StopPlaceFragment[]>(
    stringifyUrl(url, query),
    opts,
  );

  return result.data;
};

export const getStopPlaceConnections = async (
  fromStopPlaceId: string,
  opts?: AxiosRequestConfig,
): Promise<StopPlaceFragment[]> => {
  const url = '/bff/v2/stop-places/connections';
  const query = qs.stringify({
    authorities: AUTHORITY,
    fromStopPlaceId,
  });
  const result = await client.get<StopPlaceFragment[]>(
    stringifyUrl(url, query),
    opts,
  );

  return result.data;
};

export const getStopPlaceDistances = async (
  fromStopPlaceId: string,
  opts?: AxiosRequestConfig,
): Promise<StopPlaceFragment[]> => {
  const url = '/bff/v2/stop-places/distances';
  const query = qs.stringify({
    authorities: AUTHORITY,
    fromStopPlaceId,
    transportModes: [TransportMode.Water],
  });
  const result = await client.get<StopPlaceFragment[]>(
    stringifyUrl(url, query),
    opts,
  );

  return result.data;
};

export type DefinedStopPlaceDistance = {
  isDefined: boolean;
  distance?: number;
};

/**
 * Check whether a distance is defined between two stop places, in either
 * direction. Unlike `getStopPlaceDistances`, distances calculated via other stop
 * places do not count as defined.
 */
export const getDefinedStopPlaceDistance = async (
  fromStopPlaceId: string,
  toStopPlaceId: string,
  opts?: AxiosRequestConfig,
): Promise<DefinedStopPlaceDistance> => {
  const url = '/bff/v2/stop-places/distances/defined';
  const query = qs.stringify({fromStopPlaceId, toStopPlaceId});
  const result = await client.get<DefinedStopPlaceDistance>(
    stringifyUrl(url, query),
    opts,
  );

  return result.data;
};
