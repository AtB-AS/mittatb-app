import {
  claimSchoolTransport,
  SchoolTransportResponse,
} from '@atb/api/school-transport';
import {RequestError} from '@atb/api/utils';
import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useAuthContext} from '@atb/modules/auth';
import {invalidateFareContractsQuery} from '@atb/modules/ticketing';
import {schoolTransportQueryKey} from './use-get-school-transport-query';

export const useClaimSchoolTransportMutation = () => {
  const queryClient = useQueryClient();
  const {userId} = useAuthContext();
  return useMutation<SchoolTransportResponse, RequestError>({
    mutationFn: () => claimSchoolTransport(),
    onSuccess: (data) => {
      queryClient.setQueryData([schoolTransportQueryKey, userId], data);
      if (data.status === 'done') {
        invalidateFareContractsQuery(queryClient);
      }
    },
  });
};
