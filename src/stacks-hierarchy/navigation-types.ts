import {NavigationProp, NavigatorScreenParams} from '@react-navigation/native';
import {StackScreenProps} from '@react-navigation/stack';
import {TabNavigatorStackParams} from '@atb/stacks-hierarchy/Root_TabNavigatorStack';
import {Location, StoredLocationFavorite} from '@atb/modules/favorites';
import {
  Root_LocationSearchByTextScreenParams,
  SelectableLocationType,
} from '@atb/stacks-hierarchy/Root_LocationSearchByTextScreen';
import {Root_PurchaseOverviewScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen';
import {Root_PurchaseFareZonesSearchByTextScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseFareZonesSearchByTextScreen/navigation-types';
import {Root_PurchaseConfirmationScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseConfirmationScreen';
import {Root_PurchaseHarborSearchScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseHarborSearchScreen/navigation-types';
import {
  ParkingViolationType,
  PreReq,
  ShmoBooking,
  ShmoDamage,
  ShmoPricingPlan,
} from '@atb/api/types/mobility';
import type {PriceAdjustmentType} from '@atb/api/types/benefit';
import {Root_ChooseTicketRecipientScreenParams} from '@atb/stacks-hierarchy/Root_ChooseTicketRecipientScreen/navigation-types';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import type {TripAnalytics} from '@atb/screen-components/travel-details-screens';
import {Root_SmartParkAndRideEditScreenParams} from '@atb/stacks-hierarchy/Root_SmartParkAndRide/navigation-types';
import {Root_OnboardingCarouselStackParams} from './Root_OnboardingCarouselStack';
import {UserProfileWithCountAndOffer} from './Root_PurchaseOverviewScreen/use-offer-state';
import {FareContractState} from '@atb-as/utils';
import {FormFactor} from '@atb/api/types/generated/mobility-types_v2';
export type Root_AddEditFavoritePlaceScreenParams = {
  editItem?: StoredLocationFavorite;
  searchLocation?: SelectableLocationType;
};

export type Root_PurchaseFareZonesSearchByMapScreenParams = {
  selection: PurchaseSelectionType;
};

export type Root_LocationSearchByMapScreenParams = {
  resultKey: string;
  title: string;
  initialLocation?: Location;
};

type ReceiptScreenRouteParams = {
  orderId: string;
  orderVersion: string;
};

type FareContractDetailsRouteParams = {
  fareContractId: string;
};

type Root_RefundConfirmationScreenParams = {
  orderId: string;
  fareProductType: string | undefined;
  state: FareContractState;
};

type TicketInformationScreenParams = {
  preassignedFareProductId: string | undefined;
  userProfilesWithCountAndOffer?: UserProfileWithCountAndOffer[];
  userProfileId?: string;
};

export type Root_LoginOptionsScreenParams = {
  showGoBack?: boolean;
};

export type Root_LoginConfirmCodeScreenParams = {
  phoneNumber: string;
};

export type EmailCodePurpose = 'signup' | 'verify' | 'reset';

export type Root_LoginEmailInputScreenParams = {
  /** Shown when the flow had to restart, e.g. after the app was killed. */
  notice?: 'session_lost';
};

export type Root_LoginEmailPasswordScreenParams = {
  email: string;
  /** Shown when the password was lost from memory during verification. */
  notice?: 'password_lost';
};

export type Root_LoginEmailCreatePasswordScreenParams = {
  email: string;
  purpose: 'signup' | 'reset';
};

export type Root_LoginEmailConfirmCodeScreenParams = {
  email: string;
  purpose: EmailCodePurpose;
  /**
   * When the code was sent. A new value (after a resend from another screen)
   * clears the input and restarts the resend countdown.
   */
  codeSentAt: number;
};

export type Root_LoginRequiredForFareProductScreenParams = {
  title?: string;
  text?: string;
};

type Root_ParkingViolationsPhotoParams = {
  selectedViolations: ParkingViolationType[];
};

type Root_ParkingViolationsQrParams = Root_ParkingViolationsPhotoParams & {
  photo: string;
};

type Root_ParkingViolationsConfirmationParams = {
  providerName: string | undefined;
};

type Root_ParkingPhotoScreenParams = {
  bookingId: ShmoBooking['bookingId'];
};

type ShmoOperatorParams = {operatorId: string} & (
  | {vehicleId: string | undefined; vehicleTypeId?: string}
  | {bookingId: string | undefined}
  | {stationId: string | undefined; vehicleTypeId?: string}
);
export type ShmoHelpParams = ShmoOperatorParams & {
  formFactor?: FormFactor;
  systemId?: string;
};
type Root_ShmoHelpScreenParams = ShmoHelpParams;
type Root_ContactShmoOperatorScreenParams = ShmoHelpParams;

export type ReportShmoDamageParams = {
  operatorId: string;
  bookingId: string;
  supportedDamages: ShmoDamage[];
};
type Root_ReportShmoDamageScreenParams = ReportShmoDamageParams;

type Root_ShmoPricingDetailsScreenParams = {
  pricingPlan: ShmoPricingPlan;
  priceAdjustments?: PriceAdjustmentType[];
};

type Root_ContactShmoOperatorConfirmationScreenParams = {
  operatorName: string;
};

type Root_PurchaseAsAnonymousConsequencesScreenParams = {
  showLoginButton: boolean | undefined;
};

type Root_ConfirmationScreenParams = {
  message: string;
  // Time that must be wait until onComplete is called (in milliseconds)
  delayBeforeCompleted?: number;
  nextScreen: NextScreenParams<'Root_TabNavigatorStack'>;
};

type Root_TripSearchScreenParams = {
  selection: PurchaseSelectionType;
  mode?: 'Ticket' | 'TravelSearch';
  tripAnalytics?: TripAnalytics;
};

export type NextScreenParams<
  T extends keyof RootStackParamList = keyof RootStackParamList,
> = {
  [S in T]: {
    screen: S;
    params: RootStackParamList[S];
  };
}[T];

export type RootStackParamList = StackParams<{
  Root_ExtendedOnboardingStack: undefined;
  Root_ConsiderTravelTokenChangeScreen: undefined;
  Root_SelectTravelTokenScreen: undefined;
  Root_TabNavigatorStack: NavigatorScreenParams<TabNavigatorStackParams>;
  Root_LocationSearchByTextScreen: Root_LocationSearchByTextScreenParams;
  Root_LocationSearchByMapScreen: Root_LocationSearchByMapScreenParams;
  Root_ScanQrCodeScreen: undefined;
  Root_AddEditFavoritePlaceScreen: Root_AddEditFavoritePlaceScreenParams;
  Root_SearchFavoritePlaceScreen: undefined;
  Root_PurchaseOverviewScreen: Root_PurchaseOverviewScreenParams;
  Root_PurchaseConfirmationScreen: Root_PurchaseConfirmationScreenParams;
  Root_PurchaseFareZonesSearchByMapScreen: Root_PurchaseFareZonesSearchByMapScreenParams;
  Root_PurchaseFareZonesSearchByTextScreen: Root_PurchaseFareZonesSearchByTextScreenParams;
  Root_PurchaseHarborSearchScreen: Root_PurchaseHarborSearchScreenParams;
  Root_PurchaseAsAnonymousConsequencesScreen: Root_PurchaseAsAnonymousConsequencesScreenParams;
  Root_FareContractDetailsScreen: FareContractDetailsRouteParams;
  Root_RefundConfirmationScreen: Root_RefundConfirmationScreenParams;
  Root_ReceiptScreen: ReceiptScreenRouteParams;
  Root_TicketInformationScreen: TicketInformationScreenParams;
  Root_LoginAvailableFareContractWarningScreen: undefined;
  Root_LoginOptionsScreen: Root_LoginOptionsScreenParams;
  Root_LoginOtherMethodsScreen: undefined;
  Root_LoginConfirmCodeScreen: Root_LoginConfirmCodeScreenParams;
  Root_LoginPhoneInputScreen: undefined;
  Root_LoginEmailInputScreen: Root_LoginEmailInputScreenParams;
  Root_LoginEmailPasswordScreen: Root_LoginEmailPasswordScreenParams;
  Root_LoginEmailCreatePasswordScreen: Root_LoginEmailCreatePasswordScreenParams;
  Root_LoginEmailConfirmCodeScreen: Root_LoginEmailConfirmCodeScreenParams;
  Root_LoginRequiredForFareProductScreen: Root_LoginRequiredForFareProductScreenParams;
  Root_ParkingViolationsSelectScreen: undefined;
  Root_ParkingViolationsPhotoScreen: Root_ParkingViolationsPhotoParams;
  Root_ParkingViolationsQrScreen: Root_ParkingViolationsQrParams;
  Root_ParkingViolationsConfirmationScreen: Root_ParkingViolationsConfirmationParams;
  Root_ShmoHelpScreen: Root_ShmoHelpScreenParams;
  Root_ShmoOnboardingScreen: {formFactor?: FormFactor; preReqs?: PreReq[]};
  Root_ShmoPricingDetailsScreen: Root_ShmoPricingDetailsScreenParams;
  Root_ContactShmoOperatorScreen: Root_ContactShmoOperatorScreenParams;
  Root_ReportShmoDamageScreen: Root_ReportShmoDamageScreenParams;
  Root_ContactShmoOperatorConfirmationScreen: Root_ContactShmoOperatorConfirmationScreenParams;
  Root_NotificationPermissionScreen: undefined;
  Root_LocationWhenInUsePermissionScreen: undefined;
  Root_ChooseTicketRecipientScreen: Root_ChooseTicketRecipientScreenParams;
  Root_ConfirmationScreen: Root_ConfirmationScreenParams;
  Root_ParkingPhotoScreen: Root_ParkingPhotoScreenParams;
  Root_SupportPhotoScreen: {debug?: boolean};
  Root_TripSelectionScreen: Root_TripSearchScreenParams;
  Root_SmartParkAndRideAddScreen: undefined;
  Root_SmartParkAndRideEditScreen: Root_SmartParkAndRideEditScreenParams;
  Root_OnboardingCarouselStack: Root_OnboardingCarouselStackParams;
  Root_TravelAidOnboardingScreen: undefined;
}>;

export type RootNavigationProps = NavigationProp<RootStackParamList>;
export type RootStackProps = RootStackScreenProps<keyof RootStackParamList>;

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  StackScreenProps<RootStackParamList, T>;

export type CustomScreenParams = {
  /**
   * Parameter which can be used to override the transition specified in the
   * stack navigator.
   */
  transitionOverride?: 'slide-from-right' | 'slide-from-bottom';
};

/**
 * This type is meant to be used on every stack params specification. It both:
 * - Checks that each key in the stack param list ends with "Screen" or "Stack"
 * - Adds the CustomScreenParams to the mapped value type, which makes it
 *   possible to set transition when navigating.
 */
export type StackParams<
  T extends {
    [K in keyof T]: K extends string
      ? K extends `${string}Screen` | `${string}Stack`
        ? object | undefined
        : never
      : never;
  },
> = {
  [K in keyof T]: T[K] extends undefined
    ? CustomScreenParams | undefined
    : T[K] & CustomScreenParams;
};
