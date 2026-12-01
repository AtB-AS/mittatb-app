import {useQuery} from '@tanstack/react-query';
import type {PreassignedFareProduct} from '@atb/modules/ticketing';
import {useAuthContext} from '@atb/modules/auth';
import {ONE_HOUR_MS} from '@atb/utils/durations';
import {getFareProductBenefits} from '../api/api';

export const useFareProductBenefitsQuery = (
  productId: PreassignedFareProduct['id'] | undefined,
  userProfileId: string | undefined,
) => {
  const {userId, authStatus} = useAuthContext();
  return useQuery({
    queryKey: ['fare-product-benefits', userId, productId, userProfileId],
    queryFn: () =>
      productId ? getFareProductBenefits(productId, userProfileId) : [],
    staleTime: ONE_HOUR_MS,
    gcTime: ONE_HOUR_MS,
    enabled: authStatus === 'authenticated',
  });
};
