import {BookingAvailabilityType} from '@atb-as/utils';

export type TripPatternDisabledReason =
  | 'expired_fare_contract'
  | 'inactive_fare_contract';

export type BookingDisabledReason =
  | TripPatternDisabledReason
  | BookingAvailabilityType.Closed
  | BookingAvailabilityType.SoldOut;

/**
 * Whether a specific trip can be booked, as shown before entering the purchase
 * flow. `unknown` means the status could not be determined, in which case the
 * purchase flow is left to handle it.
 */
export type TripBookingStatus =
  | {type: 'loading'}
  | {type: 'cancelled'}
  | {type: 'sold_out'}
  | {type: 'closed'}
  | {type: 'available'; availableSeats?: number}
  | {type: 'unknown'};
