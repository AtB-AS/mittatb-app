import {z} from 'zod';
import {
  FormFactor,
  PropulsionType,
} from '@atb/api/types/generated/mobility-types_v2';
import {isValidPhoneNumber} from 'libphonenumber-js';
import {isValidEmail} from '@atb/utils/validation';
import {Feature, MultiPolygon, Point, Polygon} from 'geojson';
import {Base64ImageSchema} from '@atb/utils/image';
import {BenefitSchema} from '@atb/api/types/benefit';
import {PriceAdjustmentSchema} from '@atb/api/types/price-adjustment';
import {LanguageAndTextTypeArray} from '@atb-as/config-specs/lib/common';

export const ViolationsReportingInitQuerySchema = z.object({
  lng: z.string(),
  lat: z.string(),
});
export type ViolationsReportingInitQuery = z.infer<
  typeof ViolationsReportingInitQuerySchema
>;

export const ViolationsReportingProviderSchema = z.object({
  id: z.number().optional(),
  name: z.string(),
  image: z
    .object({
      type: z.string(),
      base64: z.string(),
    })
    .optional(),
});
export type ViolationsReportingProvider = z.infer<
  typeof ViolationsReportingProviderSchema
>;

export const ParkingViolationTypeSchema = z.object({
  code: z.string(),
  /** @deprecated Icon is only used by the app in v. 1.61 and earlier */
  icon: z.string(),
});
export type ParkingViolationType = z.infer<typeof ParkingViolationTypeSchema>;

export const ViolationsReportingInitQueryResultSchema = z.object({
  providers: z.array(ViolationsReportingProviderSchema),
  violations: z.array(ParkingViolationTypeSchema),
});
export type ViolationsReportingInitQueryResult = z.infer<
  typeof ViolationsReportingInitQueryResultSchema
>;

export const ViolationsVehicleLookupQuerySchema = z.object({
  qr: z.string(),
});
export type ViolationsVehicleLookupQuery = z.infer<
  typeof ViolationsVehicleLookupQuerySchema
>;

export const ViolationsVehicleLookupQueryResultSchema = z.object({
  provider_id: z.number(),
  vehicle_id: z.string(),
});
export type ViolationsVehicleLookupQueryResult = z.infer<
  typeof ViolationsVehicleLookupQueryResultSchema
>;

export const ViolationsReportQuerySchema = z.object({
  providerId: z.number().optional(),
  longitude: z.number(),
  latitude: z.number(),
  image: Base64ImageSchema.optional(),
  imageType: z.string().optional(),
  qr: z.string().optional(),
  appId: z.string().optional(),
  violations: z.array(z.string()).optional(),
  timestamp: z.string(),
});
export type ViolationsReportQuery = z.infer<typeof ViolationsReportQuerySchema>;

export const ViolationsReportQueryResultSchema = z.object({
  status: z.literal('OK'),
});
export type ViolationsReportQueryResult = z.infer<
  typeof ViolationsReportQueryResultSchema
>;

/** Note: The shared mobility types below come from the `mobility` and `entur-client` crates in the mobility service. */

const ShmoPricingSegmentSchema = z.object({
  start: z
    .number()
    .int()
    .describe(
      'The minute or km at which this segment rate starts being charged (inclusive)',
    ),
  end: z
    .number()
    .int()
    .nullish()
    .describe(
      'The minute or km at which the rate will no longer apply (exclusive). If not provided, the rate applies until the trip ends.',
    ),
  interval: z
    .number()
    .int()
    .describe(
      'Interval in minutes or kms at which the rate of this segment is reapplied. An interval of 0 indicates the rate is only charged once.',
    ),
  rate: z
    .number()
    .describe(
      'Rate that is charged for each minute or km interval after the start. Can be a negative number, indicating a discount.',
    ),
});

export type ShmoPricingSegment = z.infer<typeof ShmoPricingSegmentSchema>;

const ShmoPricingPlanSchema = z.object({
  currency: z.string().describe('Currency in ISO 4217 code'),
  price: z.number().describe('Fare price in the specified currency'),
  perMinPricing: z
    .array(ShmoPricingSegmentSchema)
    .nullish()
    .describe('Array of pricing segments, optional'),
  perKmPricing: z
    .array(ShmoPricingSegmentSchema)
    .nullish()
    .describe('Array of pricing segments per kilometer, optional'),
});

export type ShmoPricingPlan = z.infer<typeof ShmoPricingPlanSchema>;

export const FormFactorSchema = z.enum(
  Object.values(FormFactor) as [FormFactor, ...FormFactor[]],
);

const PropulsionTypeSchema = z.enum(
  Object.values(PropulsionType) as [PropulsionType, ...PropulsionType[]],
);

const MapItemPropulsionTypeSchema = z.enum([
  ...(Object.values(PropulsionType) as [PropulsionType, ...PropulsionType[]]),
  'COMBINED',
]);

export enum ShmoBookingState {
  NOT_STARTED = 'NOT_STARTED',
  PREPARING = 'PREPARING',
  IN_USE = 'IN_USE',
  PAUSED = 'PAUSED',
  FINISHING = 'FINISHING',
  FINISHED = 'FINISHED',
  CANCELLED = 'CANCELLED',
}

// Inferring schema from enum instead of the other way around
// this allows the enums to be used directly
const ShmoBookingStateSchema = z.enum(
  Object.values(ShmoBookingState) as [ShmoBookingState, ...ShmoBookingState[]],
);

const ShmoPricingSchema = z.object({
  currentAmount: z.number(),
  finalAmount: z.number().nullish(),
  priceAdjustments: z.array(PriceAdjustmentSchema).nullish(),
});

export type ShmoPricing = z.infer<typeof ShmoPricingSchema>;

const ShmoOperatorSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export type ShmoOperator = z.infer<typeof ShmoOperatorSchema>;

const TranslationSchema = z.object({
  language: z.string(),
  value: z.string(),
});

export type TranslatedString = z.infer<typeof TranslationSchema>[];

const LocalizedStringSchema = z.object({
  translation: z.array(TranslationSchema).optional(),
});

export type LocalizedString = z.infer<typeof LocalizedStringSchema>;

const RentalAppPlatformSchema = z.object({
  discoveryUri: z.string().nullable(),
  storeUri: z.string().nullable(),
});

export type RentalAppPlatform = z.infer<typeof RentalAppPlatformSchema>;

const BrandAssetsSchema = z.object({
  brandImageUrl: z.string().nullable(),
  brandImageUrlDark: z.string().nullable(),
  brandLastModified: z.string().nullable(),
});

export type BrandAssets = z.infer<typeof BrandAssetsSchema>;

const SystemSchema = z.object({
  id: z.string(),
  operator: z.object({
    id: z.string(),
    name: LocalizedStringSchema,
  }),
  name: LocalizedStringSchema,
  brandAssets: BrandAssetsSchema.nullable().optional(),
  rentalApps: z
    .object({
      android: RentalAppPlatformSchema.optional(),
      ios: RentalAppPlatformSchema.optional(),
    })
    .nullable()
    .optional(),
  openingHours: z.string().nullable().optional(),
});

export type System = z.infer<typeof SystemSchema>;

const VehicleTypeSchema = z.object({
  id: z.string(),
  maxRangeMeters: z.number().nullable().optional(),
  formFactor: z.enum(FormFactor),
  propulsionType: z.enum(PropulsionType),
  make: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  name: LocalizedStringSchema,
  vehicleImage: z.string().nullable().optional(),
});

export type VehicleType = z.infer<typeof VehicleTypeSchema>;

const RentalUrisSchema = z
  .object({
    android: z.string().nullable().optional(),
    ios: z.string().nullable().optional(),
  })
  .nullable();

export type RentalUris = z.infer<typeof RentalUrisSchema>;

export const BonusOfferSchema = z.object({
  bonusProductId: z.string(),
  priceAdjustments: z.array(PriceAdjustmentSchema),
});

export type BonusOffer = z.infer<typeof BonusOfferSchema>;

export enum ActionButtonType {
  START_TRIP = 'START_TRIP',
  APP_SWITCH = 'APP_SWITCH',
}

export enum PreReqType {
  OPENING_HOURS = 'OPENING_HOURS',
  IS_LOGGED_IN = 'IS_LOGGED_IN',
  TERMS_AND_CONDITIONS = 'TERMS_AND_CONDITIONS',
  AGE_VERIFICATION = 'AGE_VERIFICATION',
  PAYMENT_METHOD = 'PAYMENT_METHOD',
  PRECISE_LOCATION = 'PRECISE_LOCATION',
  // Client-only value, never sent by the server. Anything the server sends that doesn't match
  // one of the variants above is coerced into this by PreReqSchema.
  UNSUPPORTED = 'UNSUPPORTED',
}

const SupportedPreReqSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal(PreReqType.OPENING_HOURS),
    openingTime: z.string().optional(),
  }),
  z.object({type: z.literal(PreReqType.IS_LOGGED_IN)}),
  z.object({type: z.literal(PreReqType.TERMS_AND_CONDITIONS)}),
  z.object({
    type: z.literal(PreReqType.AGE_VERIFICATION),
    minAge: z.number(),
  }),
  z.object({type: z.literal(PreReqType.PAYMENT_METHOD)}),
  z.object({type: z.literal(PreReqType.PRECISE_LOCATION)}),
]);

export const PreReqSchema = z.union([
  SupportedPreReqSchema,
  z
    .object({type: z.string()})
    .transform(() => ({type: PreReqType.UNSUPPORTED as const})),
]);

export type PreReq = z.infer<typeof PreReqSchema>;

export const ActionButtonSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal(ActionButtonType.START_TRIP),
    preReqs: z.array(PreReqSchema).default([]),
  }),
  z.object({
    type: z.literal(ActionButtonType.APP_SWITCH),
    url: z.string().optional(),
    label: LanguageAndTextTypeArray.default([]),
  }),
]);

export type ActionButton = z.infer<typeof ActionButtonSchema>;

export const VehicleSchema = z.object({
  id: z.string(),
  lat: z.number(),
  lon: z.number(),
  currentFuelPercent: z.number().nullable().optional(),
  currentRangeMeters: z.number(),
  isReserved: z.boolean(),
  isDisabled: z.boolean(),
  availableUntil: z.string().nullable().optional(),
  pricingPlan: ShmoPricingPlanSchema,
  system: SystemSchema,
  station: z.object({id: z.string()}).nullable().optional(),
  rentalUris: RentalUrisSchema.nullable().optional(),
  vehicleType: VehicleTypeSchema,
  // Tolerant: a malformed/unknown benefit shape degrades to undefined rather
  // than failing the whole vehicle parse.
  benefit: BenefitSchema.nullable().optional().catch(undefined),
  bonusOffer: BonusOfferSchema.nullable().optional(),
  actionButton: ActionButtonSchema.nullable().optional(),
  maxRentalDuration: z.number().nullish(),
});

export type Vehicle = z.infer<typeof VehicleSchema>;

export const VehicleAppSwitchSchema = z.object({url: z.string()});

export type VehicleAppSwitch = z.infer<typeof VehicleAppSwitchSchema>;

const StationVehicleTypeSchema = z.object({
  id: z.string(),
  formFactor: z.enum(FormFactor),
  propulsionType: z.enum(PropulsionType),
  maxRangeMeters: z.number().nullable().optional(),
  riderCapacity: z.number().nullable().optional(),
  make: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  vehicleImage: z.string().nullable().optional(),
  name: LocalizedStringSchema.nullable().optional(),
  pricingPlans: z.array(ShmoPricingPlanSchema).nullable().optional(),
});

const VehicleTypeAvailabilitySchema = z.object({
  count: z.number(),
  vehicleType: StationVehicleTypeSchema,
});

export type StationVehicleTypeAvailability = z.infer<
  typeof VehicleTypeAvailabilitySchema
>;

const StationOpeningHoursStatusSchema = z.object({
  isClosed: z.boolean(),
  openingTime: z.string().optional(),
});

export const StationSchema = z.object({
  id: z.string(),
  lat: z.number(),
  lon: z.number(),
  capacity: z.number().nullable().optional(),
  numDocksAvailable: z.number().optional(),
  name: LocalizedStringSchema,
  system: SystemSchema,
  rentalUris: RentalUrisSchema.optional(),
  vehicleTypesAvailable: z.array(VehicleTypeAvailabilitySchema).optional(),
  pricingPlans: z.array(ShmoPricingPlanSchema).optional(),
  openingHoursStatus: StationOpeningHoursStatusSchema.optional(),
});

export type Station = z.infer<typeof StationSchema>;

export enum VehicleComponent {
  FRONT = 'FRONT',
  REAR = 'REAR',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
  TOP = 'TOP',
  BOTTOM = 'BOTTOM',
  INTERIOR = 'INTERIOR',
  TIRE = 'TIRE',
  ANCILLARY = 'ANCILLARY',
  OTHER = 'OTHER',
}

export const ShmoDamageSchema = z.object({
  vehicleComponent: z.enum(VehicleComponent),
  description: z.string(),
  vehicleComponentName: z.string().nullish(),
});

export type ShmoDamage = z.infer<typeof ShmoDamageSchema>;

export enum Weekday {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

const WeekdaySchema = z.enum(Weekday);

const OpeningHoursIntervalSchema = z.object({
  opens: z.string(),
  closes: z.string(),
});

export type OpeningHoursInterval = z.infer<typeof OpeningHoursIntervalSchema>;

const OpeningHoursDayRangeSchema = z.object({
  fromWeekday: WeekdaySchema,
  toWeekday: WeekdaySchema,
  intervals: z.array(OpeningHoursIntervalSchema),
});

export type OpeningHoursDayRange = z.infer<typeof OpeningHoursDayRangeSchema>;

export const SystemOpeningHoursSchema = z.object({
  schedule: z.array(OpeningHoursDayRangeSchema).optional(),
});

export type SystemOpeningHours = z.infer<typeof SystemOpeningHoursSchema>;

export const AssetSchema = z.object({
  id: z.string().nullish(),
  operator: ShmoOperatorSchema,
  systemId: z.string().nullish(),
  vehicleTypeId: z.string().nullish(),
  vehicleCode: z.string().nullish(),
  stationId: z.string().nullish(),
  licensePlate: z.string().nullish(),
  stateOfCharge: z.number().int().nullish(),
  currentRangeMeters: z.number().int().nullish(),
  formFactor: FormFactorSchema.nullish(),
  propulsionType: PropulsionTypeSchema.nullish(),
  stationSlotName: z.string().nullish(),
  maxRentalDuration: z.number().nullish(),
  supportedDamages: z.array(ShmoDamageSchema).nullish(),
});

export const ShmoBookingSchema = z.object({
  bookingId: z.string().uuid(),
  state: ShmoBookingStateSchema,
  orderId: z.string(),
  pricingPlan: ShmoPricingPlanSchema,
  departureTime: z.coerce.date().nullish(),
  arrivalTime: z.coerce.date().nullish(),
  pricing: ShmoPricingSchema,
  asset: AssetSchema,
  comment: z.string().nullish(),
});

export type ShmoBooking = z.infer<typeof ShmoBookingSchema>;

const longitude = z
  .number()
  .min(-180, {message: 'longitude must be greater than or equal to -180'})
  .max(180, {message: 'longitude must be less than or equal to 180'});
const latitude = z
  .number()
  .min(-90, {message: 'latitude must be greater than or equal to -90'})
  .max(90, {message: 'latitude must be less than or equal to 90'});

const ShmoCoordinatesSchema = z.object({
  longitude,
  latitude,
  altitude: z.number().nullish(),
});

export const InitShmoOneStopBookingRequestBodySchema = z.object({
  recurringPaymentId: z.number().int(),
  coordinates: ShmoCoordinatesSchema,
  assetId: z
    .string()
    .nullish()
    .optional()
    .describe('This is the same id as vehicleId from the mobility API'),
  operatorId: z.string(),
  vehicleTypeId: z.string().nullish().optional(),
  stationId: z.string().nullish().optional(),
  bonusProductId: z.string().nullish().optional(),
});

export type InitShmoOneStopBookingRequestBody = z.infer<
  typeof InitShmoOneStopBookingRequestBodySchema
>;

export enum ShmoBookingEventType {
  PAUSE = 'PAUSE',
  RESUME = 'RESUME',
  START_FINISHING = 'START_FINISHING',
  FINISH = 'FINISH',
}

export const ShmoImageFileSchema = z.object({
  fileName: z.string(),
  fileType: z.string(),
  fileData: z.string().describe('base64 encoded image data'),
});

export enum SupportType {
  UNABLE_TO_OPEN = 'UNABLE_TO_OPEN',
  UNABLE_TO_CLOSE = 'UNABLE_TO_CLOSE',
  REFUND = 'REFUND',
  ACCIDENT_OR_BROKEN = 'ACCIDENT_OR_BROKEN',
  OTHER = 'OTHER',
}

export const MAX_SUPPORT_COMMENT_LENGTH = 400;
export const MAX_UPLOAD_IMAGE_COUNT = 3;
export const SUPPORT_IMAGE_MAX_SIZE = 1024;

export const VehiclesRequestBodySchema = z.object({
  stationId: z.string().nullish(),
  vehicleTypeIds: z.array(z.string()).nullish(),
  propulsionType: z.string().nullish(),
  sort: z.string().nullish(),
  maxCount: z.number().int().nullish(),
});

export type VehiclesRequestBody = z.infer<typeof VehiclesRequestBodySchema>;

export type ContactInfoRequirement = 'email' | 'emailOrPhone';

const contactInformationEndUserSchema = (requires: ContactInfoRequirement) =>
  z
    .object({
      phonePrefix: z.string().nullish(),
      phoneNumber: z.string().nullish(),
      email: z.string().nullish(),
    })
    .transform((data) => ({
      phone:
        data.phonePrefix && data.phoneNumber
          ? `+${data.phonePrefix}${data.phoneNumber}`
          : undefined,
      email: data.email || undefined,
    }))
    .superRefine((data, ctx) => {
      const email = data.email || undefined;
      const addIssue = (path: 'email' | 'phone') =>
        ctx.addIssue({code: 'custom', path: [path]});

      if (requires === 'email' && (!email || !isValidEmail(email))) {
        addIssue('email');
      }

      if (requires === 'emailOrPhone') {
        if (!email && !data.phone) {
          addIssue('email');
          addIssue('phone');
        }
        if (email && !isValidEmail(email)) addIssue('email');
      }

      if (data.phone && !isValidPhoneNumber(data.phone)) addIssue('phone');
    });

const sendSupportRequestBodySchema = (requires: ContactInfoRequirement) =>
  z.object({
    bookingId: z.string().uuid().nullish(),
    assetId: z.string().nullish(),
    stationId: z.string().nullish(),
    supportType: z.nativeEnum(SupportType),
    contactInformationEndUser: contactInformationEndUserSchema(requires),
    comment: z.string().max(MAX_SUPPORT_COMMENT_LENGTH).nullish(),
    place: z
      .object({
        coordinates: ShmoCoordinatesSchema,
        name: z.string().nullish(),
      })
      .nullish(),
    files: z.array(ShmoImageFileSchema).max(MAX_UPLOAD_IMAGE_COUNT).nullish(),
    damages: z.array(ShmoDamageSchema).nullish(),
  });

export const SendSupportRequestBodySchema =
  sendSupportRequestBodySchema('email');

export const SendDamageReportBodySchema =
  sendSupportRequestBodySchema('emailOrPhone');

export type SendSupportRequestBodyInput = z.input<
  typeof SendSupportRequestBodySchema
>;

export type SendSupportRequestBody = z.infer<
  typeof SendSupportRequestBodySchema
>;

type PauseEvent = {event: ShmoBookingEventType.PAUSE};
type ResumeEvent = {event: ShmoBookingEventType.RESUME};
type StartFinishingEvent = {event: ShmoBookingEventType.START_FINISHING};
type FinishEvent = {
  event: ShmoBookingEventType.FINISH;
} & z.infer<typeof ShmoImageFileSchema>;

export type ShmoBookingEvent =
  | PauseEvent
  | ResumeEvent
  | StartFinishingEvent
  | FinishEvent;

export type AssetFromQrCodeResponse = z.infer<typeof AssetSchema>;

export const AssetFromQrCodeQuerySchema = z.object({
  qrCodeUrl: z
    .string()
    .min(1, {message: 'qrCodeUrl must be at least 1 character long'}),
  longitude: longitude.optional(),
  latitude: latitude.optional(),
});

export type AssetFromQrCodeQuery = z.infer<typeof AssetFromQrCodeQuerySchema>;

export const OperatorSchema = z.object({
  id: z.string(),
  name: LocalizedStringSchema,
  qrScanEnabled: z.boolean().optional().default(false),
});

export const OperatorsResponseSchema = z.object({
  operators: z.array(OperatorSchema).nullable(),
});

export type Translation = z.infer<typeof TranslationSchema>;
export type Operator = z.infer<typeof OperatorSchema>;
export type OperatorsResponse = z.infer<typeof OperatorsResponseSchema>;

const ShmoFaqSchema = z.object({
  id: z.string(),
  title: LocalizedStringSchema,
  description: LocalizedStringSchema,
});

export const ShmoFaqsResponseSchema = z.object({
  faqs: z.array(ShmoFaqSchema),
});

export type ShmoFaq = z.infer<typeof ShmoFaqSchema>;
export type ShmoFaqsResponse = z.infer<typeof ShmoFaqsResponseSchema>;

const GeoJsonCoordinatesSchema = z.union([
  z.tuple([longitude, latitude]), // lon, lat
  z.tuple([longitude, latitude, z.number()]), // lon, lat, altitude
]);

const GeoJsonFeatureWithPointGeometrySchema = z.object({
  type: z.literal('Feature'),
  geometry: z.object({
    type: z.literal('Point'),
    coordinates: GeoJsonCoordinatesSchema,
  }),
  // properties placeholder — empty object by default
  properties: z.object({}).passthrough(),
}) satisfies z.ZodType<Feature<Point>>;

// See martin.yaml -> stations, in the tile server
export const StationFeaturePropertiesSchema = z.object({
  id: z.string(),
  system_id: z.string(),
  vehicle_type_form_factor: FormFactorSchema,
  vehicle_type_propulsion_type: MapItemPropulsionTypeSchema,
  num_vehicles_available: z.number(),
  capacity: z.number().nullable().optional(),
  num_docks_available: z.number().optional(),
  name: z.string().optional(),
  count: z.literal(1),
  is_virtual_station: z.boolean(),
});
export type StationFeatureProperties = z.infer<
  typeof StationFeaturePropertiesSchema
>;

export const StationFeatureSchema =
  GeoJsonFeatureWithPointGeometrySchema.extend({
    properties: StationFeaturePropertiesSchema,
  });
export type StationFeature = z.infer<typeof StationFeatureSchema>;

// common properties for all clustered features (vehicles and stations)
export const ClusterPropertiesBaseSchema = z.object({
  count: z.number().gt(1),
  vehicle_type_form_factor: FormFactorSchema,
  vehicle_type_propulsion_type: MapItemPropulsionTypeSchema,
  cluster_extent_meters: z.number().optional(),
});

// See martin.yaml -> vehicles_clustered, in the tile server
export const VehiclesClusteredPropertiesSchema = ClusterPropertiesBaseSchema;

export type VehiclesClusteredProperties = z.infer<
  typeof VehiclesClusteredPropertiesSchema
>;

export const VehiclesClusteredFeatureSchema =
  GeoJsonFeatureWithPointGeometrySchema.extend({
    properties: VehiclesClusteredPropertiesSchema,
  });
export type VehiclesClusteredFeature = z.infer<
  typeof VehiclesClusteredFeatureSchema
>;

// See martin.yaml -> vehicles, in the tile server
export const VehicleFeaturePropertiesSchema = z.object({
  id: z.string(),
  system_id: z.string(),
  count: z.literal(1),
  vehicle_type_form_factor: FormFactorSchema,
  vehicle_type_propulsion_type: MapItemPropulsionTypeSchema,
  num_vehicles_available: z.never().optional(), // to differenciate from station features, which have this field
});

export type VehicleFeatureProperties = z.infer<
  typeof VehicleFeaturePropertiesSchema
>;

export const VehicleFeatureSchema =
  GeoJsonFeatureWithPointGeometrySchema.extend({
    properties: VehicleFeaturePropertiesSchema,
  });
export type VehicleFeature = z.infer<typeof VehicleFeatureSchema>;

// See martin.yaml -> stations_clustered, in the tile server
export const StationsClusteredPropertiesSchema =
  ClusterPropertiesBaseSchema.extend({
    num_vehicles_available: z.number(),
    capacity: z.number(),
  });
export type StationsClusteredProperties = z.infer<
  typeof StationsClusteredPropertiesSchema
>;

export const StationsClusteredFeatureSchema =
  GeoJsonFeatureWithPointGeometrySchema.extend({
    properties: StationsClusteredPropertiesSchema,
  });
export type StationsClusteredFeature = z.infer<
  typeof StationsClusteredFeatureSchema
>;

export const VirtualStationFeaturePropertiesSchema = z.object({
  id: z.string(),
  system_id: z.string(),
  type: z.literal('station'),
  is_virtual: z.literal(true),
  num_spaces_available: z.number().optional(),
});

export const VirtualStationFeatureSchema =
  GeoJsonFeatureWithPointGeometrySchema.extend({
    properties: VirtualStationFeaturePropertiesSchema,
  });
export type VirtualStationFeature = z.infer<typeof VirtualStationFeatureSchema>;

// MVT decoders collapse a MULTIPOLYGON with a single polygon to "Polygon",
// so the wire geometry can be either shape.
export const VirtualStationAreaFeatureSchema = z.object({
  type: z.literal('Feature'),
  geometry: z.discriminatedUnion('type', [
    z.object({
      type: z.literal('Polygon'),
      coordinates: z.array(z.array(GeoJsonCoordinatesSchema)),
    }),
    z.object({
      type: z.literal('MultiPolygon'),
      coordinates: z.array(z.array(z.array(GeoJsonCoordinatesSchema))),
    }),
  ]),
  properties: VirtualStationFeaturePropertiesSchema,
}) satisfies z.ZodType<Feature<Polygon | MultiPolygon>>;
export type VirtualStationAreaFeature = z.infer<
  typeof VirtualStationAreaFeatureSchema
>;

export const DateResponseSchema = z.object({
  birthdate: z.string().nullable(),
});
export type DateResponse = z.infer<typeof DateResponseSchema>;
