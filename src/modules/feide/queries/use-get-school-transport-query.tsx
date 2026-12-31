import {useQuery} from '@tanstack/react-query';
import {ONE_MINUTE_MS} from '@atb/utils/durations';
import {getSchoolTransport} from '@atb/api/school-transport';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useAuthContext} from '@atb/modules/auth';

export const schoolTransportQueryKey = 'getSchoolTransport';

export const useGetSchoolTransportQuery = ({enabled}: {enabled: boolean}) => {
  const {isFeideConnectionEnabled} = useFeatureTogglesContext();
  const {userId, authStatus} = useAuthContext();
  return useQuery({
    enabled:
      enabled && isFeideConnectionEnabled && authStatus === 'authenticated',
    queryKey: [schoolTransportQueryKey, userId],
    queryFn: ({signal}) => getSchoolTransport({signal}),
    staleTime: ONE_MINUTE_MS,
    gcTime: ONE_MINUTE_MS,
    refetchOnMount: 'always',
  });
};
