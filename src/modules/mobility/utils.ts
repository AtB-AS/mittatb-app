import {Feature, Point, Position} from 'geojson';
import {
  FormFactorFilterType,
  getVisibleRange,
  MobilityMapFilterType,
  toFeaturePoint,
} from '@atb/modules/map';
import buffer from '@turf/buffer';
import difference from '@turf/difference';
import {featureCollection} from '@turf/helpers';

import {Platform} from 'react-native';
import {
  FormFactor,
  PropulsionType,
} from '@atb/api/types/generated/mobility-types_v2';
import {AnyMode, AnySubMode} from '@atb/components/icon-box';
import {
  dictionary,
  getTextForLanguage,
  Language,
  TranslateFunction,
} from '@atb/translations';
import {MobilityTexts} from '@atb/translations/screens/subscreens/MobilityTexts';
import {ShmoHelpTexts} from '@atb/translations/screens/ShmoHelp';
import {capitalizeFirstLetter} from '@atb/utils/text';
import {MobilityOperatorType} from '@atb-as/config-specs/lib/mobility';
import {PriceAdjustmentEnum} from '@atb-as/config-specs/lib/mobility';
import {TransportModeType} from '@atb-as/config-specs/lib/common';
import type {BenefitType, PriceAdjustmentType} from '@atb/api/types/benefit';
import {
  BatteryEmpty,
  BatteryFull,
  BatteryHigh,
  BatteryLow,
  BatteryMedium,
} from '@atb/assets/svg/mono-icons/miscellaneous';
import {
  OpeningHoursDayRange,
  RentalUris,
  ShmoBooking,
  ShmoBookingState,
  ShmoPricingPlan,
  ShmoPricingSegment,
  StationFeature,
  StationFeatureSchema,
  StationsClusteredFeature,
  StationsClusteredFeatureSchema,
  VehicleFeature,
  VehicleFeatureSchema,
  VehiclesClusteredFeature,
  VehiclesClusteredFeatureSchema,
  VirtualStationAreaFeature,
  VirtualStationAreaFeatureSchema,
  VirtualStationFeature,
  VirtualStationFeatureSchema,
  Weekday,
} from '@atb/api/types/mobility';
import {TFunc} from '@leile/lobo-t';
import {ErrorResponse, formatNumberToString} from '@atb-as/utils';
import {
  Day,
  formatLocaleTime,
  formatToWeekday,
  getWeekdayName,
  isWithin24Hours,
} from '@atb/utils/date';
import {FormattedRatePerUnit} from './types';
import {ThemedElectricCityBike, ThemedScooter} from '@atb/theme/ThemedAssets';
import {getCurrencySymbol} from '@atb/translations/currency';
import {isErrorResponse} from '@atb/api/utils';

export const isStationCluster = (
  feature: Feature<Point> | undefined,
): feature is StationsClusteredFeature =>
  StationsClusteredFeatureSchema.safeParse(feature).success;

export const isVehicleCluster = (
  feature: Feature<Point> | undefined,
): feature is VehiclesClusteredFeature =>
  VehiclesClusteredFeatureSchema.safeParse(feature).success;

export const isVehicle = (
  feature: Feature<Point> | undefined,
): feature is VehicleFeature => VehicleFeatureSchema.safeParse(feature).success;

export const isScooter = (
  feature: Feature<Point> | undefined,
): feature is VehicleFeature & {
  properties: {
    vehicle_type_form_factor: FormFactor.Scooter | FormFactor.ScooterStanding;
  };
} =>
  isVehicle(feature) &&
  (feature.properties.vehicle_type_form_factor === FormFactor.Scooter ||
    feature.properties.vehicle_type_form_factor === FormFactor.ScooterStanding);

export const isBicycle = (
  feature: Feature<Point> | undefined,
): feature is VehicleFeature & {
  properties: {vehicle_type_form_factor: FormFactor.Bicycle};
} =>
  isVehicle(feature) &&
  feature?.properties?.vehicle_type_form_factor === FormFactor.Bicycle;

// A free floating car, as opposed to isCarStation, which is a car sharing station.
export const isCar = (
  feature: Feature<Point> | undefined,
): feature is VehicleFeature & {
  properties: {vehicle_type_form_factor: FormFactor.Car};
} =>
  isVehicle(feature) &&
  feature?.properties?.vehicle_type_form_factor === FormFactor.Car;

export const isClusteredStation = (
  feature: Feature<Point> | undefined,
): feature is StationsClusteredFeature =>
  StationsClusteredFeatureSchema.safeParse(feature).success;

export const isStation = (
  feature: Feature<Point> | undefined,
): feature is StationFeature => StationFeatureSchema.safeParse(feature).success;

export const isVirtualStation = (
  feature: Feature | undefined,
): feature is VirtualStationFeature =>
  VirtualStationFeatureSchema.safeParse(feature).success;

export const isVirtualStationArea = (
  feature: Feature | undefined,
): feature is VirtualStationAreaFeature =>
  VirtualStationAreaFeatureSchema.safeParse(feature).success;

export const isBikeStation = (
  feature: Feature<Point> | undefined,
): feature is StationFeature & {
  properties: {vehicle_type_form_factor: FormFactor.Bicycle};
} =>
  isStation(feature) &&
  feature.properties?.vehicle_type_form_factor === FormFactor.Bicycle;

export const isCarStation = (
  feature: Feature<Point> | undefined,
): feature is StationFeature & {
  properties: {vehicle_type_form_factor: FormFactor.Car};
} =>
  isStation(feature) &&
  feature.properties?.vehicle_type_form_factor === FormFactor.Car;

export const isActiveTripBooking = (
  booking: ShmoBooking | null | undefined,
): boolean =>
  booking?.state === ShmoBookingState.IN_USE ||
  booking?.state === ShmoBookingState.PAUSED ||
  booking?.state === ShmoBookingState.FINISHING;

/** Treats regular and cargo bicycles as the same kind of vehicle. */
export const isBicycleFormFactor = (
  formFactor: FormFactor | undefined | null,
): boolean =>
  formFactor === FormFactor.Bicycle || formFactor === FormFactor.CargoBicycle;

export const isActiveBikeTripBooking = (
  booking: ShmoBooking | null | undefined,
): boolean =>
  isActiveTripBooking(booking) &&
  booking?.asset.formFactor === FormFactor.Bicycle;

/**
 * Determines if vehicles need to be reloaded, by checking if the
 * previously loaded area covers the shown area.
 *
 * @param prevArea Area in which vehicles are already loaded
 * @param shownArea Area currently visible in the map
 * @return false if the previous area covers the shown area and no reload is
 * needed, otherwise true
 */
export const needsReload = (
  prevArea: AreaState | undefined,
  shownArea: AreaState,
): boolean => {
  if (!prevArea) return true;

  const prevAreaFeature = extend(
    toFeaturePoint({lat: prevArea.lat, lon: prevArea.lon}),
    prevArea.range,
  );
  const newAreaFeature = extend(
    toFeaturePoint({lat: shownArea.lat, lon: shownArea.lon}),
    shownArea.range,
  );

  if (!prevAreaFeature || !newAreaFeature) return true;

  // If the previous area covers the new area the 'difference' will return null
  const diff = difference(featureCollection([newAreaFeature, prevAreaFeature]));
  return Boolean(diff);
};

/**
 * Gets the radius to load vehicles within. Radius is calculated by
 * using the distance from the map center point to it's furthest edge,
 * and then add 'buffer' meters to load some vehicles outside the currently
 * visible bounds.
 * @param bbox Current visible bounds
 * @param buffer The number of meters to extend radius outside current bounds.
 */
export const getRadius = (bbox: Position[], buffer: number) => {
  const range = getVisibleRange(bbox);
  return Math.ceil(range / 2) + buffer;
};

export const extend = (midpoint: Feature<Point>, range: number) =>
  buffer(midpoint, range, {units: 'meters'});

export type AreaState = {
  lat: number;
  lon: number;
  range: number;
};

export const getRentalAppUri = <T extends {rentalUris?: RentalUris}>(
  t: T | undefined | null,
) => (Platform.OS === 'ios' ? t?.rentalUris?.ios : t?.rentalUris?.android);

export const hasMultiplePricingPlans = (plan: ShmoPricingPlan) =>
  (plan.perKmPricing && plan.perMinPricing) ||
  (plan.perKmPricing && plan.perKmPricing.length > 1) ||
  (plan.perMinPricing && plan.perMinPricing.length > 1);

export const formatMinuteBoundaryWithUnit = (
  minutes: number,
  t: TranslateFunction,
): string =>
  minutes < 60
    ? `${minutes} ${t(dictionary.date.units.short.minute)}`
    : t(
        MobilityTexts.pricingDetails.hoursAndMinutes(
          Math.floor(minutes / 60),
          minutes % 60,
        ),
      );

/**
 * Formats a minute range for display, collapsing the unit to a single
 * trailing occurrence when both boundaries share it (e.g. "0-45 min",
 * "1-5 timer"), and spelling out both boundaries when they don't
 * (e.g. "30 min-1 time").
 */
export const formatMinuteRange = (
  start: number,
  end: number,
  t: TranslateFunction,
): string => {
  if (end < 60) {
    return `${start}-${end} ${t(dictionary.date.units.short.minute)}`;
  }
  if (start >= 60 && start % 60 === 0 && end % 60 === 0) {
    return `${start / 60}-${formatMinuteBoundaryWithUnit(end, t)}`;
  }
  return `${formatMinuteBoundaryWithUnit(start, t)}-${formatMinuteBoundaryWithUnit(end, t)}`;
};

export const formatRange = (
  rangeInMeters: number | null | undefined,
  language: Language,
) => {
  if (rangeInMeters == null) return '- -';
  const rangeInKm =
    rangeInMeters > 5000
      ? (rangeInMeters / 1000).toFixed(0)
      : formatNumberToString(rangeInMeters / 1000, language, 0, 1);
  return `${rangeInKm} km`;
};

const getPercentageBattery = (batteryPercentage: number) => {
  let newBatteryPercentage = batteryPercentage;
  if (batteryPercentage % 1 !== 0 && batteryPercentage < 1) {
    newBatteryPercentage = batteryPercentage * 100;
  } else if (batteryPercentage % 1 !== 0) {
    newBatteryPercentage = Math.round(batteryPercentage);
  }
  return newBatteryPercentage;
};

export const getBatteryLevelIcon = (batteryPercentage: number) => {
  const newBatteryPercentage = getPercentageBattery(batteryPercentage);

  if (newBatteryPercentage >= 77) {
    return BatteryFull;
  } else if (newBatteryPercentage >= 36) {
    return BatteryHigh;
  } else if (newBatteryPercentage >= 16) {
    return BatteryMedium;
  } else if (newBatteryPercentage >= 3) {
    return BatteryLow;
  } else {
    return BatteryEmpty;
  }
};

export const formatRatePerUnit = (
  pricingPlan: ShmoPricingPlan,
  language: Language,
): FormattedRatePerUnit | undefined => {
  const perMinPrice = pricingPlan.perMinPricing?.[0];
  const perKmPrice = pricingPlan?.perKmPricing?.[0];

  if (perMinPrice) {
    return {
      rate: perMinPrice.rate,
      formattedRate: `${formatNumberToString(perMinPrice.rate, language)} ${getCurrencySymbol(pricingPlan.currency)}`,
      perUnit: 'min',
      interval: perMinPrice.interval,
    };
  } else if (perKmPrice) {
    return {
      rate: perKmPrice.rate,
      formattedRate: `${formatNumberToString(perKmPrice.rate, language)} ${getCurrencySymbol(pricingPlan.currency)}`,
      perUnit: 'km',
      interval: perKmPrice.interval,
    };
  }
  return undefined;
};

export const isShowAll = (
  filter: MobilityMapFilterType,
  formFactor: FormFactor,
) => !!filter[formFactor]?.showAll;

// The benefit is already resolved and system-filtered server-side, so the app
// just reads the relevant price adjustment off it.
export const getFreeUnlock = (
  benefit: BenefitType | undefined,
): PriceAdjustmentType | undefined =>
  benefit?.priceAdjustments?.find(
    (e) => e.adjustmentType === PriceAdjustmentEnum.enum.FREE_UNLOCK,
  );

export const getFreeMinutes = (
  benefit: BenefitType | undefined,
): PriceAdjustmentType | undefined =>
  benefit?.priceAdjustments?.find(
    (e) => e.adjustmentType === PriceAdjustmentEnum.enum.FREE_MINUTES,
  );

/** How long a segment lasts. Without an `end` its rate runs to the end of the trip. */
const segmentDuration = (segment: ShmoPricingSegment): number =>
  segment.end != null ? segment.end - segment.start : Infinity;

/**
 * How many minutes of a trip a FREE_MINUTES discount makes free.
 */
export const computeFreeMinuteCount = (
  discount: PriceAdjustmentType,
  perMinPricing: ShmoPricingSegment[],
): number => {
  let remainingDiscount = Math.abs(discount.amount);
  let freeMinutes = 0;

  for (const segment of perMinPricing) {
    if (remainingDiscount <= 0) break;
    const duration = segmentDuration(segment);

    // A rate of zero or less costs nothing: free, discount untouched.
    if (segment.rate <= 0) {
      freeMinutes += duration;
      continue;
    }

    // Interval zero is one charge for the whole segment: all or nothing.
    if (segment.interval === 0) {
      if (remainingDiscount < segment.rate) continue;
      freeMinutes += duration;
      remainingDiscount -= segment.rate;
      continue;
    }

    // Otherwise whole intervals only, and no more than the segment holds.
    const intervals = Math.min(
      Math.floor(remainingDiscount / segment.rate),
      Math.ceil(duration / segment.interval),
    );
    freeMinutes += Math.min(intervals * segment.interval, duration);
    remainingDiscount -= intervals * segment.rate;
  }

  // Minutes with no price — before the first segment, or in a gap between two —
  // are free for everyone. So a discount covering every priced minute reaches
  // the end of the pricing, which is later than the durations add up to.
  const pricedMinutes = perMinPricing.reduce(
    (sum, segment) => sum + segmentDuration(segment),
    0,
  );
  // Undefined when the last segment never ends, leaving no end to reach.
  const pricingEnd = perMinPricing[perMinPricing.length - 1]?.end;
  return pricingEnd != null && freeMinutes >= pricedMinutes
    ? pricingEnd
    : freeMinutes;
};

export const getNewFilterState = (
  isChecked: boolean,
  selectedOperator: string,
  currentFilter: FormFactorFilterType | undefined,
  allOperators: MobilityOperatorType[],
): FormFactorFilterType => {
  if (isChecked) {
    // Add checked operator to list
    const operators = [...(currentFilter?.operators ?? []), selectedOperator];
    // If all operators are checked, set 'showAll' to true, rather that having all operators explicitly in the list.
    // This allows for showing operators that do not exist in the whitelist
    return operators.length === allOperators.length
      ? {
          operators: [],
          showAll: true,
        }
      : {
          operators,
          showAll: false,
        };
  }
  // If only one operator exists, treat unselecting this as unselecting all
  if (allOperators.length === 1) {
    return {
      operators: [],
      showAll: false,
    };
  }
  // If 'showAll' was true at the time of unchecking one, all other operators should be added to the list.
  const operators = currentFilter?.showAll
    ? allOperators.map((o) => o.id).filter((o) => o !== selectedOperator)
    : (currentFilter?.operators?.filter(
        (o: string) => o !== selectedOperator,
      ) ?? []);
  return {
    operators,
    showAll: false,
  };
};

export const isVehicleNotAvailableError = (error: unknown) =>
  isErrorResponse(error) &&
  error.http.code === 404 &&
  error.kind === 'NOT_FOUND';

export const formatFriendlyShmoErrorMessage = (
  errorResponse: ErrorResponse,
  fallbackMessage: string,
) => {
  const detailWithMessage = errorResponse.details?.find(
    (detail: any) => detail?.userFriendlyErrorMessage,
  ) as {userFriendlyErrorMessage?: string} | undefined;

  return detailWithMessage?.userFriendlyErrorMessage ?? fallbackMessage;
};

/**
 * Formats a future reopening time for the "vehicle/station closed" message. Beyond 24 hours away
 * (e.g. a holiday or weekend closure), the bare clock time is ambiguous about which day it refers
 * to, so this prefixes it with the weekday name (e.g. "fredag kl. 06:00").
 */
export const formatReopensAt = (
  openingTime: string,
  language: Language,
  t: TFunc<typeof Language>,
) => {
  const time = formatLocaleTime(openingTime, language);
  if (isWithin24Hours(new Date(), openingTime)) {
    return time;
  }
  const weekday = formatToWeekday(openingTime, language, 'EEEE');
  return `${weekday} ${t(dictionary.date.atTime)} ${time}`;
};

// date-fns' Day convention: 0 = Sunday, ..., 6 = Saturday.
const WEEKDAY_TO_DAY: Record<Weekday, Day> = {
  [Weekday.SUNDAY]: 0,
  [Weekday.MONDAY]: 1,
  [Weekday.TUESDAY]: 2,
  [Weekday.WEDNESDAY]: 3,
  [Weekday.THURSDAY]: 4,
  [Weekday.FRIDAY]: 5,
  [Weekday.SATURDAY]: 6,
};

/**
 * Formats a weekly opening-hours schedule into one display line per day-range group, e.g.
 * "Mandag - torsdag: 00:00-23:59", or "Søndag: Stengt" for a day-range with no open intervals.
 */
export const formatOpeningHoursSchedule = (
  schedule: OpeningHoursDayRange[],
  language: Language,
  t: TFunc<typeof Language>,
): string[] =>
  schedule.map((dayRange) => {
    const fromName = getWeekdayName(
      WEEKDAY_TO_DAY[dayRange.fromWeekday],
      language,
    );
    const label =
      dayRange.fromWeekday === dayRange.toWeekday
        ? fromName
        : `${fromName} - ${getWeekdayName(WEEKDAY_TO_DAY[dayRange.toWeekday], language)}`;
    const hours = dayRange.intervals.length
      ? dayRange.intervals
          .map(({opens, closes}) => `${opens}-${closes}`)
          .join(', ')
      : t(ShmoHelpTexts.closed);
    return `${capitalizeFirstLetter(label)}: ${hours}`;
  });

/**
 * Finds brand image URL for an operator from the mobility operators data
 * @param operatorId - The ID of the operator
 * @param mobilityOperators - Array of mobility operators
 * @returns {string | undefined} The brand image URL if found, otherwise undefined
 */
export const findOperatorBrandImageUrl = (
  operatorId: string,
  mobilityOperators: MobilityOperatorType[] | undefined | null,
) =>
  mobilityOperators?.find((op) => op.id === operatorId)?.brandAssets
    ?.brandImageUrl;

/**
 * Only operators that name a specific model (cars, e.g. "Suzuki S-Cross 2024") give useful
 * vehicle type names. Bike/scooter names are generic and poorly localized ("Traditional bike"
 * tagged as nb), so our own label is used for those.
 * TODO: Revisit when operators provide better vehicle type names.
 */
export const getVehicleTypeName = (
  vehicleType: {
    formFactor: FormFactor;
    propulsionType?: PropulsionType;
    make?: string | null;
    model?: string | null;
    name?: {translation?: {language: string; value: string}[]} | null;
  },
  language: Language,
  t: TranslateFunction,
): string => {
  const isCar = vehicleType.formFactor === FormFactor.Car;
  const makeModel = isCar
    ? [vehicleType.make, vehicleType.model].filter(Boolean).join(' ')
    : undefined;
  const operatorVehicleTypeName = isCar
    ? getTextForLanguage(vehicleType.name?.translation, language)
    : undefined;
  return (
    operatorVehicleTypeName ||
    makeModel ||
    t(
      MobilityTexts.vehicleName(
        vehicleType.formFactor,
        false,
        vehicleType.propulsionType,
      ),
    )
  );
};

export const getTransportModeAndSubMode = (
  formFactor: FormFactor | undefined | null,
  propulsionType?: PropulsionType | undefined | null,
): {mode: AnyMode; subMode: AnySubMode | undefined} => {
  switch (formFactor) {
    case FormFactor.CargoBicycle:
    case FormFactor.Bicycle:
      if (
        propulsionType === PropulsionType.Electric ||
        propulsionType === PropulsionType.ElectricAssist
      ) {
        return {mode: 'bicycle', subMode: 'ebicycle'};
      }
      return {mode: 'bicycle', subMode: undefined};
    case FormFactor.Scooter:
    case FormFactor.ScooterStanding:
      return {mode: 'scooter', subMode: 'escooter'};
    case FormFactor.Car:
      return {mode: 'car', subMode: undefined};
    default:
      return {mode: 'unknown', subMode: undefined};
  }
};

/**
 * Maps a transport mode to the mobility form factors it represents. Inverse of
 * the form-factor → mode mapping in `getTransportModeAndSubMode`. Used to drive
 * the map filter (keyed by form factor) from a bonus product group's transport
 * mode. Returns an empty array for modes with no mobility form factor.
 */
export const getFormFactorsFromTransportMode = (
  transportMode: TransportModeType,
): FormFactor[] => {
  switch (transportMode) {
    case 'bicycle':
      return [FormFactor.Bicycle];
    case 'scooter':
      return [FormFactor.Scooter, FormFactor.ScooterStanding];
    case 'car':
      return [FormFactor.Car];
    default:
      return [];
  }
};

export function isSvgUrl(url: string) {
  try {
    const u = new URL(url);
    return u.pathname.toLowerCase().endsWith('.svg');
  } catch {
    return false;
  }
}

export function getThemedIllustrationForFormFactor(formFactor: FormFactor) {
  switch (formFactor) {
    case FormFactor.Scooter:
    case FormFactor.ScooterStanding:
      return ThemedScooter;
    case FormFactor.Bicycle:
      return ThemedElectricCityBike;
    default:
      return null;
  }
}
