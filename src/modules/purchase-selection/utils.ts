import type {PreassignedFareProduct} from '@atb/modules/ticketing';
import type {
  PurchaseSelectionBuilderInput,
  PurchaseSelectionType,
  ForcedSelectionChange,
} from './types';
import {FareZoneWithMetadata} from '@atb/modules/fare-zones-selector';
import turfBooleanPointInPolygon from '@turf/boolean-point-in-polygon';
import {UserProfileWithCount} from '@atb/modules/fare-contracts';
import {
  type FareProductTypeConfig,
  FareZone,
  type SupplementProduct,
  UserProfile,
} from '@atb-as/config-specs';
import {isValidDateTimeString} from '@atb/utils/date';
import {decodePolylineEncodedGeometry} from '@atb/utils/decode-polyline-geometry';
import {isProductSellableInApp} from '@atb/utils/is-product-sellable-in-app';

/**
 * This implementation assumes that input.preassignedFareProducts always has at least one
 * produdct for the given configType
 */
export const getDefaultProduct = (
  input: PurchaseSelectionBuilderInput,
  configType: string,
) =>
  input.preassignedFareProducts
    .filter((product) =>
      isProductSellableInApp(product, input.customerProfile, input.appVersion),
    )
    .filter((product) => product.type === configType)
    .reduce((selected, current) => (current.isDefault ? current : selected));

/**
 * This implementation assumes that input.fareZones always has at least one
 * selectable zone for the given product
 */
export const getDefaultZones = (
  input: PurchaseSelectionBuilderInput,
  typeConfig: FareProductTypeConfig,
  product: PreassignedFareProduct,
): PurchaseSelectionType['zones'] | undefined => {
  if (getPlaceSelectionMode(typeConfig) !== 'zones') return undefined;

  const selectableZones = input.fareZones.filter((zone) =>
    isSelectableZone(product, zone),
  );

  let zonesWithMetadata: PurchaseSelectionType['zones'] | undefined = undefined;
  if (input.currentCoordinates) {
    const {longitude, latitude} = input.currentCoordinates;
    const zoneFromLocation = selectableZones.find((t) =>
      turfBooleanPointInPolygon(
        [longitude, latitude],
        decodePolylineEncodedGeometry(t.geometry),
      ),
    );
    if (zoneFromLocation) {
      zonesWithMetadata = {
        from: {...zoneFromLocation, resultType: 'geolocation'},
        to: {...zoneFromLocation, resultType: 'geolocation'},
      };
    }
  }

  if (!zonesWithMetadata) {
    // Fall back to the user's previously selected zones when both are still
    // selectable for the current product.
    const previousFrom = input.previousZoneIds
      ? selectableZones.find((z) => z.id === input.previousZoneIds?.from)
      : undefined;
    const previousTo = input.previousZoneIds
      ? selectableZones.find((z) => z.id === input.previousZoneIds?.to)
      : undefined;
    if (previousFrom && previousTo) {
      if (typeConfig.configuration.zoneSelectionMode === 'single') {
        // If only one zone is allowed, use stored from zone as both from and to
        zonesWithMetadata = {
          from: {...previousFrom, resultType: 'zone'},
          to: {...previousFrom, resultType: 'zone'},
        };
      } else {
        zonesWithMetadata = {
          from: {...previousFrom, resultType: 'zone'},
          to: {...previousTo, resultType: 'zone'},
        };
      }
    }
  }

  if (!zonesWithMetadata) {
    const zone = selectableZones.reduce((selected, current) =>
      current.isDefault ? current : selected,
    );
    const defaultZone: FareZoneWithMetadata = {...zone, resultType: 'zone'};
    zonesWithMetadata = {from: defaultZone, to: defaultZone};
  }

  return zonesWithMetadata;
};

export const getDefaultStopPlaces = (
  typeConfig: FareProductTypeConfig,
): PurchaseSelectionType['stopPlaces'] | undefined => {
  if (getPlaceSelectionMode(typeConfig) !== 'stop-places') return undefined;
  return {from: undefined, to: undefined};
};

/**
 * This implementation assumes that input.userProfiles always has at least one
 * selectable userProfile for the given product. Otherwise it will crash.
 */
export const getDefaultUserProfiles = (
  input: PurchaseSelectionBuilderInput,
  product: PreassignedFareProduct,
): UserProfileWithCount[] => {
  const profile = input.userProfiles
    .filter((profile) => isSelectableProfile(product, profile))
    .reduce((selected, current) =>
      current.userTypeString === input.defaultUserTypeString
        ? current
        : selected,
    );
  return [{...profile, count: 1}];
};

export const isSelectableProduct = (
  input: PurchaseSelectionBuilderInput,
  currentSelection: PurchaseSelectionType,
  product: PreassignedFareProduct,
) => {
  if (currentSelection.fareProductTypeConfig.type !== product.type) {
    return false;
  }
  return isProductSellableInApp(
    product,
    input.customerProfile,
    input.appVersion,
  );
};

export const isSelectableProfile = (
  product: PreassignedFareProduct,
  profile: UserProfile | UserProfileWithCount,
) =>
  (!product.limitations.userProfiles && !product.limitations.userProfileRefs) ||
  product.limitations.userProfiles?.some(
    (allowed) => profile.id === allowed.userProfileRef,
  ) ||
  product.limitations.userProfileRefs?.some(
    (allowedRef) => profile.id === allowedRef,
  );

export const isSelectableSupplementProduct = (
  product: PreassignedFareProduct,
  supplementProduct: SupplementProduct,
) => {
  const supplementProductLimitations =
    product.limitations.supplementProductRefs;
  if (!supplementProductLimitations) {
    // There are no limitations, all supplement products are allowed
    return true;
  }
  return supplementProductLimitations.some(
    (allowedSupplementProductId) =>
      supplementProduct.id === allowedSupplementProductId,
  );
};

export const isSelectableZone = (
  product: PreassignedFareProduct,
  zone: FareZone,
) => {
  const zoneLimitations = product.limitations.fareZoneRefs;
  const emptyLimitations = !zoneLimitations?.length;
  return (
    emptyLimitations ||
    zoneLimitations.some((allowedZoneId) => zone.id === allowedZoneId)
  );
};

export const isValidSelection = (
  input: PurchaseSelectionBuilderInput,
  selection: PurchaseSelectionType,
) => {
  const isProductValid = isSelectableProduct(
    input,
    selection,
    selection.preassignedFareProduct,
  );
  if (!isProductValid) return false;

  const areProfilesValid = selection.userProfilesWithCount.every((p) =>
    isSelectableProfile(selection.preassignedFareProduct, p),
  );
  if (!areProfilesValid) return false;

  const areSupplementProductsValid =
    selection.supplementProductsWithCount.every((sp) =>
      isSelectableSupplementProduct(
        selection.originFareContract?.product ??
          selection.preassignedFareProduct,
        sp,
      ),
    );
  if (!areSupplementProductsValid) return false;

  const isFromZoneValid = selection.zones
    ? isSelectableZone(selection.preassignedFareProduct, selection.zones.from)
    : true;
  if (!isFromZoneValid) return false;

  const isToZoneValid = selection.zones
    ? isSelectableZone(selection.preassignedFareProduct, selection.zones.to)
    : true;
  if (!isToZoneValid) return false;

  const isDateValid = selection.travelDate
    ? isValidDateTimeString(selection.travelDate)
    : true;
  if (!isDateValid) return false;

  return true;
};

export const getPlaceSelectionMode = (
  typeConfig: FareProductTypeConfig,
): 'zones' | 'stop-places' | 'none' => {
  switch (typeConfig.configuration.zoneSelectionMode) {
    case 'multiple':
    case 'multiple-zone':
    case 'multiple-stop':
    case 'single':
    case 'single-zone':
    case 'single-stop':
      return 'zones';
    case 'multiple-stop-harbor':
      return 'stop-places';
    case 'none':
      return 'none';
  }
};

/**
 * Apply product change on a purcase selection, returning a new selection with
 * the new product applied, and also the existing user profiles and zones
 * selection are validated in regard to limitations on the new product. If the
 * current profiles/zones are not applicable, then defaults are applied.
 *
 * Returns the resulting selection along with a list of forced changes applied
 * (e.g. user profiles or zones that were swapped because they aren't available
 * for the new product). Call sites can use the list to notify the user about
 * the changes.
 */
export const applyProductChange = (
  input: PurchaseSelectionBuilderInput,
  currentSelection: PurchaseSelectionType,
  product: PreassignedFareProduct,
): {
  selection: PurchaseSelectionType;
  forcedChanges: ForcedSelectionChange[];
} => {
  const selectableProfiles = currentSelection.userProfilesWithCount.filter(
    (up) => isSelectableProfile(product, up),
  );
  const selectableSupplements =
    currentSelection.supplementProductsWithCount.filter((sp) =>
      isSelectableSupplementProduct(product, sp),
    );

  const isFromZoneValid =
    !currentSelection.zones ||
    isSelectableZone(product, currentSelection.zones.from);

  const isToZoneValid =
    !currentSelection.zones ||
    isSelectableZone(product, currentSelection.zones.to);

  const bothZonesValid = isFromZoneValid && isToZoneValid;
  const newZones = bothZonesValid
    ? undefined
    : getDefaultZones(input, currentSelection.fareProductTypeConfig, product);

  const userProfiles =
    !selectableProfiles.length && !selectableSupplements.length
      ? getDefaultUserProfiles(input, product)
      : selectableProfiles;

  const isTravellerSelectionVisible =
    currentSelection.fareProductTypeConfig.configuration
      .travellerSelectionMode !== 'none';

  const forcedChanges: ForcedSelectionChange[] = [];
  if (
    isTravellerSelectionVisible &&
    !isUserProfilesWithCountEqual(
      currentSelection.userProfilesWithCount,
      userProfiles,
    )
  ) {
    forcedChanges.push('userProfile');
  }
  if (!bothZonesValid) {
    forcedChanges.push('zone');
  }
  if (
    selectableSupplements.length !==
    currentSelection.supplementProductsWithCount.length
  ) {
    forcedChanges.push('supplementProduct');
  }

  return {
    selection: {
      ...currentSelection,
      preassignedFareProduct: product,
      userProfilesWithCount: userProfiles,
      supplementProductsWithCount: selectableSupplements,
      zones: newZones ?? currentSelection.zones,
    },
    forcedChanges,
  };
};

const isUserProfilesWithCountEqual = (
  a: UserProfileWithCount[],
  b: UserProfileWithCount[],
): boolean => {
  if (a.length !== b.length) return false;
  const aById = new Map(a.map((p) => [p.id, p.count]));
  return b.every((p) => aById.get(p.id) === p.count);
};

export const isWithinUserProfileMaxCount = (
  product: PreassignedFareProduct,
  profile: UserProfileWithCount,
) => {
  const maxCount = product.limitations.userProfiles?.find(
    (allowedUserProfile) => profile.id === allowedUserProfile.userProfileRef,
  )?.maxCount;

  return profile.count <= (maxCount ?? Number.POSITIVE_INFINITY);
};

export const isWithinMaxCountPerOrder = (
  product: PreassignedFareProduct,
  profiles: UserProfileWithCount[],
) => {
  const maxCountPerOrder = product.limitations.maxCountPerOrder;
  if (maxCountPerOrder == null) return true;
  const totalCount = profiles.reduce((sum, p) => sum + p.count, 0);
  return totalCount <= maxCountPerOrder;
};
