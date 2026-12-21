import {useMutation, useQueryClient} from '@tanstack/react-query';
import {getVehicleAppSwitch} from '@atb/api/mobility';
import {useAuthContext} from '@atb/modules/auth';
import {getBonusBalanceQueryKey} from '../../bonus/queries/use-bonus-balance-query';

export type VehicleAppSwitchVariables = {
  vehicleId?: string;
  vehicleTypeId?: string;
  stationId?: string;
  bonusProductId?: string;
};

export const useVehicleAppSwitchMutation = () => {
  const queryClient = useQueryClient();
  const {userId} = useAuthContext();
  return useMutation({
    mutationKey: ['GET_VEHICLE_APP_SWITCH', userId],
    mutationFn: ({
      vehicleId,
      vehicleTypeId,
      stationId,
      bonusProductId,
    }: VehicleAppSwitchVariables) =>
      getVehicleAppSwitch(vehicleId, vehicleTypeId, stationId, bonusProductId),
    onSuccess: (_data, {bonusProductId}) => {
      if (!bonusProductId) return;
      return queryClient.invalidateQueries({
        queryKey: getBonusBalanceQueryKey(userId),
      });
    },
  });
};
