import {useQuery} from '@tanstack/react-query';
import {ONE_MINUTE_MS} from '@atb/utils/durations';
import {getVehicle} from '@atb/api/mobility';
import {useActiveShmoBookingQuery} from './use-active-shmo-booking-query';
import {isActiveTripBooking, isVehicleNotAvailableError} from '../utils';

export const getVehicleQueryKey = (
  vehicleId?: string,
  vehicleTypeId?: string,
  stationId?: string,
) => ['GET_VEHICLE', [vehicleId, vehicleTypeId, stationId]];

export const useVehicleQuery = (
  vehicleId?: string,
  vehicleTypeId?: string,
  stationId?: string,
) => {
  const {data: activeShmoBooking} = useActiveShmoBookingQuery(true);

  // A rented vehicle is removed from the vehicles feed for the duration of the
  // trip, so fetching it by id (or via the station endpoint) returns 404.
  // Disable the query while a booking is active; consumers fall back to the
  // active booking's asset for vehicle details.
  const hasActiveBooking = isActiveTripBooking(activeShmoBooking);

  return useQuery({
    queryKey: getVehicleQueryKey(vehicleId, vehicleTypeId, stationId),
    queryFn: ({signal}) =>
      getVehicle(vehicleId, vehicleTypeId, stationId, {signal}),
    gcTime: ONE_MINUTE_MS,
    refetchOnMount: 'always',
    // A vehicle that is gone (usually rented) stays gone, so neither polling nor
    // retrying helps. It shows up on the map again once it is back in the feed,
    // and reopening the sheet fetches it again.
    refetchInterval: (query) =>
      isVehicleNotAvailableError(query.state.error) ? false : ONE_MINUTE_MS,
    retry: (failureCount, error) =>
      !isVehicleNotAvailableError(error) && failureCount < 5,
    enabled: !hasActiveBooking,
  });
};
