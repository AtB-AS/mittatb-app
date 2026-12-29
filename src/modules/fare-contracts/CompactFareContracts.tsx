import {Button} from '@atb/components/button';
import {
  FareZone,
  FareZoneGroup,
  findReferenceDataById,
  SupplementProduct,
  useFirestoreConfigurationContext,
  UserProfile,
} from '@atb/modules/configuration';
import {
  CompactFareContractInfo,
  getValidityStatus,
} from '@atb/modules/fare-contracts';
import {StyleSheet} from '@atb/theme';
import {
  DashboardTexts,
  TicketingTexts,
  useTranslation,
} from '@atb/translations';
import React from 'react';
import {View, ViewStyle} from 'react-native';
import {useTimeContext} from '@atb/modules/time';
import {ContentHeading} from '@atb/components/heading';
import {
  useFareContracts,
  useGetFareProductsQuery,
  useGetSupplementProductsQuery,
  type PreassignedFareProduct,
} from '@atb/modules/ticketing';
import {FareContractInfoDetailsProps} from './sections/FareContractInfoDetailsSectionItem';
import {FareContractType, getAccesses} from '@atb-as/utils/lib/fare-contract';
import {isDefined} from '@atb/utils/presence';
import {mapToUserProfilesWithCount} from './utils';
import {mapUniqueWithCount} from '@atb/utils/unique-with-count';
import {getBaggageProducts} from './get-baggage-products';
import {getLastUsedAccess} from '@atb/modules/ticketing';
import {ONE_MINUTE_MS, ONE_SECOND_MS} from '@atb/utils/durations';

type Props = {
  onPressDetails: (fareContractId: string) => void;
  onPressBuy: () => void;
  style?: ViewStyle;
  isFocused: boolean;
};

export const CompactFareContracts: React.FC<Props> = ({
  onPressDetails,
  onPressBuy,
  style,
  isFocused,
}) => {
  const itemStyle = useStyles();

  const {serverNow} = useTimeContext(
    isFocused ? ONE_SECOND_MS * 5 : ONE_MINUTE_MS,
  );
  const {fareContracts: validFareContracts} = useFareContracts(
    {availability: 'available', status: 'valid'},
    serverNow,
  );

  const {t} = useTranslation();
  const {fareZones, fareZoneGroups, userProfiles} =
    useFirestoreConfigurationContext();
  const {data: preassignedFareProducts} = useGetFareProductsQuery();
  const {data: supplementProducts} = useGetSupplementProductsQuery();

  return (
    <View style={[style, itemStyle.container]}>
      <ContentHeading text={t(TicketingTexts.header.title)} />
      {validFareContracts.length == 0 ? (
        <Button
          surfaceColor="accent"
          expanded={true}
          text={t(DashboardTexts.buyButton)}
          onPress={onPressBuy}
          testID="buyTicketsButton"
        />
      ) : (
        <View style={itemStyle.fareContracts}>
          {validFareContracts.map((fareContract, index) => {
            const fareContractInfoDetailsProps = getFareContractInfoDetails(
              fareContract,
              serverNow,
              fareZones,
              fareZoneGroups,
              userProfiles,
              preassignedFareProducts,
              supplementProducts,
            );
            return (
              <CompactFareContractInfo
                key={fareContract.id}
                {...fareContractInfoDetailsProps}
                now={serverNow}
                onPressDetails={() => onPressDetails(fareContract.id)}
                testID={'fareContract' + index}
              />
            );
          })}
        </View>
      )}
    </View>
  );
};

export const getFareContractInfoDetails = (
  fareContract: FareContractType,
  now: number,
  fareZones: FareZone[],
  fareZoneGroups: FareZoneGroup[],
  userProfiles: UserProfile[],
  preassignedFareProducts: PreassignedFareProduct[],
  supplementProducts: SupplementProduct[],
): FareContractInfoDetailsProps => {
  const {
    endDateTime,
    fareProductRef: productRef,
    fareZoneRefs,
    groupOfFareZonesRef,
  } = fareContract.travelRights[0];
  let validTo = endDateTime.getTime();
  const validityStatus = getValidityStatus(now, fareContract);

  const firstZone = fareZoneRefs?.[0];
  const lastZone = fareZoneRefs?.slice(-1)?.[0];
  const fromFareZone = firstZone
    ? findReferenceDataById(fareZones, firstZone)
    : undefined;
  const toFareZone = lastZone
    ? findReferenceDataById(fareZones, lastZone)
    : undefined;
  const fareZoneGroup = groupOfFareZonesRef
    ? findReferenceDataById(fareZoneGroups, groupOfFareZonesRef)
    : undefined;
  const preassignedFareProduct = findReferenceDataById(
    preassignedFareProducts,
    productRef,
  );
  const userProfilesWithCount = mapToUserProfilesWithCount(
    fareContract.travelRights.map((tr) => tr.userProfileRef).filter(isDefined),
    userProfiles,
  );

  const productsInFareContract = fareContract.travelRights
    .map((tr) =>
      findReferenceDataById(preassignedFareProducts, tr.fareProductRef),
    )
    .filter(isDefined);

  const baggageProducts = getBaggageProducts(
    productsInFareContract,
    supplementProducts,
  );

  const baggageProductsWithCount = mapUniqueWithCount(
    baggageProducts,
    (a, b) => a.id === b.id,
  );

  const flattenedAccesses = getAccesses(fareContract);
  if (flattenedAccesses) {
    const {usedAccesses} = flattenedAccesses;
    const {validTo: usedAccessValidTo} = getLastUsedAccess(now, usedAccesses);
    if (usedAccessValidTo) validTo = usedAccessValidTo;
  }

  return {
    preassignedFareProduct: preassignedFareProduct,
    fromFareZone: fromFareZone,
    toFareZone: toFareZone,
    fareZoneGroup,
    userProfilesWithCount,
    baggageProductsWithCount,
    status: validityStatus,
    now: now,
    validTo: validTo,
    fareContract,
  };
};

const useStyles = StyleSheet.createThemeHook((theme) => ({
  container: {
    rowGap: theme.spacing.small,
  },
  fareContracts: {
    rowGap: theme.spacing.medium,
  },
}));
