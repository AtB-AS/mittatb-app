import {ContrastColor} from '@atb-as/theme';
import {type RecentFareContractType} from '../recent/types';
import {FareContractType, TravelRightDirection} from '@atb-as/utils';
import {ZonesFromTo} from './ZonesFromTo';
import {HarborsFromTo} from './HarborsFromTo';
import {SchoolFromTo} from './SchoolFromTo';
import {FareZoneGroupFromTo} from './FareZoneGroupFromTo';
import {
  findReferenceDataById,
  useFirestoreConfigurationContext,
  type FareZoneGroup,
} from '@atb/modules/configuration';
import {useGetFareProductsQuery} from '@atb/modules/ticketing';
import {Size} from '../utils';

type FareContractFromToBaseProps = {
  backgroundColor: ContrastColor;
  size: Size;
};

export type FareContractPropsSub = {
  fc: FareContractType;
};

export type RecentFareContractPropsSub = {
  rfc: RecentFareContractType;
};

type FareContractFromToProps = FareContractFromToBaseProps &
  (FareContractPropsSub | RecentFareContractPropsSub);

export const FareContractFromTo = (props: FareContractFromToProps) => {
  const controllerData = useFareContractFromToController(
    'rfc' in props ? props.rfc : props.fc,
  );

  if (!controllerData) return null;

  switch (controllerData.mode) {
    case FareContractFromToMode.Zones:
      return (
        <ZonesFromTo
          fareZoneRefs={controllerData.fareZoneRefs}
          size={props.size}
          backgroundColor={props.backgroundColor}
        />
      );
    case FareContractFromToMode.FareZoneGroup:
      return (
        <FareZoneGroupFromTo
          fareZoneGroup={controllerData.fareZoneGroup}
          size={props.size}
          backgroundColor={props.backgroundColor}
        />
      );
    case FareContractFromToMode.Harbors:
      return (
        <HarborsFromTo
          startPointRef={controllerData.startPointRef}
          endPointRef={controllerData.endPointRef}
          direction={controllerData.direction}
          size={props.size}
          backgroundColor={props.backgroundColor}
        />
      );
    case FareContractFromToMode.School:
      return (
        <SchoolFromTo
          schoolName={controllerData.schoolName}
          backgroundColor={props.backgroundColor}
          size={props.size}
        />
      );
  }
};

enum FareContractFromToMode {
  Zones = 'zones',
  FareZoneGroup = 'fareZoneGroup',
  Harbors = 'harbors',
  School = 'school',
}

type HarborsFromToData = {
  mode: FareContractFromToMode.Harbors;
  startPointRef: string;
  endPointRef?: string;
  direction: TravelRightDirection;
};

type ZonesFromToData = {
  mode: FareContractFromToMode.Zones;
  fareZoneRefs: string[];
};

type FareZoneGroupFromToData = {
  mode: FareContractFromToMode.FareZoneGroup;
  fareZoneGroup: FareZoneGroup;
};

type SchoolFromToData = {
  mode: FareContractFromToMode.School;
  schoolName: string;
};

type FareContractFromToControllerDataType =
  | HarborsFromToData
  | ZonesFromToData
  | FareZoneGroupFromToData
  | SchoolFromToData
  | undefined;

function useFareContractFromToController(
  fcOrRfc: FareContractType | RecentFareContractType,
): FareContractFromToControllerDataType {
  const {fareProductTypeConfigs, fareZoneGroups} =
    useFirestoreConfigurationContext();
  const {data: preassignedFareProducts} = useGetFareProductsQuery();

  if (isFareContract(fcOrRfc)) {
    const firstTravelRight = fcOrRfc.travelRights.at(0);
    if (firstTravelRight?.schoolName) {
      return {
        mode: FareContractFromToMode.School,
        schoolName: firstTravelRight.schoolName,
      };
    }
  }

  const fareProductTypeConfig = fareProductTypeConfigs.find((c) => {
    if (isFareContract(fcOrRfc)) {
      const productRef = fcOrRfc.travelRights[0].fareProductRef;
      const preassignedFareProduct = findReferenceDataById(
        preassignedFareProducts,
        productRef,
      );
      return c.type === preassignedFareProduct?.type;
    } else if (isRecentFareContract(fcOrRfc)) {
      return c.type === fcOrRfc.preassignedFareProduct.type;
    }
  });

  if (fareProductTypeConfig?.configuration.zoneSelectionMode === 'none') {
    return undefined;
  }

  const fareZoneRefs = (() => {
    if (isFareContract(fcOrRfc)) {
      const travelRight = fcOrRfc.travelRights[0];
      return travelRight.fareZoneRefs ?? [];
    } else if (isRecentFareContract(fcOrRfc)) {
      if (fcOrRfc.fromFareZone) {
        return [
          fcOrRfc.fromFareZone.id,
          ...(fcOrRfc.toFareZone ? [fcOrRfc.toFareZone.id] : []),
        ];
      }
    }
    return [];
  })();

  const direction = (() => {
    if (isFareContract(fcOrRfc)) {
      const travelRight = fcOrRfc.travelRights[0];
      if (!!travelRight.direction) {
        // A travelRight between quays (e.g. for boat)
        return travelRight.direction;
      } else if (travelRight.fareZoneRefs?.length ?? 0 > 1) {
        // A travelRight between several zones (e.g. for bus)
        return TravelRightDirection.Both;
      }
    } else if (isRecentFareContract(fcOrRfc)) {
      if (!!fcOrRfc.direction) {
        return fcOrRfc.direction;
      } else if (fcOrRfc.fromFareZone?.id !== fcOrRfc.toFareZone?.id) {
        return TravelRightDirection.Both;
      }
    }
    // Fall back to Forwards
    return TravelRightDirection.Forwards;
  })();

  const {startPointRef = undefined, endPointRef = undefined} = (() => {
    if (isFareContract(fcOrRfc)) {
      const travelRight = fcOrRfc.travelRights[0];
      const dsj = travelRight.datedServiceJourneys?.[0];
      return {
        startPointRef: travelRight.startPointRef ?? dsj?.startPointRef,
        endPointRef: travelRight.endPointRef ?? dsj?.endPointRef,
      };
    } else if (isRecentFareContract(fcOrRfc) && fcOrRfc.pointToPointValidity) {
      return {
        startPointRef: fcOrRfc.pointToPointValidity.fromPlace,
        endPointRef: fcOrRfc.pointToPointValidity.toPlace,
      };
    }
    return {};
  })();

  const fareZoneGroup = (() => {
    if (!isFareContract(fcOrRfc)) return undefined;
    const groupOfFareZonesRef = fcOrRfc.travelRights[0].groupOfFareZonesRef;
    if (!groupOfFareZonesRef) return undefined;
    return findReferenceDataById(fareZoneGroups, groupOfFareZonesRef);
  })();

  if (!!startPointRef)
    return {
      mode: FareContractFromToMode.Harbors,
      startPointRef,
      endPointRef,
      direction,
    };
  else if (fareZoneGroup)
    return {
      mode: FareContractFromToMode.FareZoneGroup,
      fareZoneGroup,
    };
  else if (!!fareZoneRefs.length)
    return {
      mode: FareContractFromToMode.Zones,
      fareZoneRefs: fareZoneRefs,
    };
}

function isFareContract(
  fcOrRfc: FareContractType | RecentFareContractType,
): fcOrRfc is FareContractType {
  return 'travelRights' in fcOrRfc;
}

function isRecentFareContract(
  fcOrRfc: FareContractType | RecentFareContractType,
): fcOrRfc is RecentFareContractType {
  return 'fromFareZone' in fcOrRfc;
}
