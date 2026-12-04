import {client} from '@atb/api';
import {LanguageAndTextTypeArray} from '@atb-as/config-specs/lib/common';
import {z} from 'zod';
import type {PreassignedFareProduct} from '@atb/modules/ticketing';

const VoucherBenefit = z.object({
  operatorId: z.string(),
  title: LanguageAndTextTypeArray.nullish().transform((v) => v ?? undefined),
  description: LanguageAndTextTypeArray.nullish().transform(
    (v) => v ?? undefined,
  ),
});
export type VoucherBenefitType = z.infer<typeof VoucherBenefit>;

export const getFareProductBenefits = (
  productId: PreassignedFareProduct['id'],
  userProfileId?: string,
): Promise<VoucherBenefitType[]> => {
  return client
    .get(`/benefit/v1/voucher/${productId}`, {
      authWithIdToken: true,
      params: {userProfileId},
    })
    .then((response) => VoucherBenefit.array().parse(response.data ?? []));
};
