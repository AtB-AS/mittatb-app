import {getFareContractInfo, hasShmoBookingId} from './utils';
import {getSingleUserProfileRef} from './get-single-user-profile-ref';
import {
  GenericSectionItem,
  LinkSectionItem,
  Section,
} from '@atb/components/sections';
import {MobilityBenefitSectionItem} from '@atb/modules/mobility';
import {FareContractTexts, useTranslation} from '@atb/translations';
import {useAuthContext} from '@atb/modules/auth';
import {useMobileTokenContext} from '@atb/modules/mobile-token';
import {useOperatorBenefitsForFareProduct} from '@atb/modules/mobility';
import {
  isCanBeConsumedNowFareContract,
  isSentOrReceivedFareContract,
  useGetFareProductsQuery,
  useSchoolCarnetInfoQuery,
} from '@atb/modules/ticketing';
import {FareContractType, getAccesses} from '@atb-as/utils';
import {ConsumeCarnetSectionitem} from './components/ConsumeCarnetSectionitem';
import {StyleSheet} from '@atb/theme';
import {ProductName} from './components/ProductName';
import {Description} from './components/FareContractDescription';
import {WithValidityLine} from './components/WithValidityLine';
import {TravelInfoSectionItem} from './components/TravelInfoSectionItem';
import {ValidityTime} from './components/ValidityTime';
import {FareContractShmoHeaderSectionItem} from './sections/FareContractShmoHeaderSectionItem';
import {ShmoTripDetailsSectionItem} from '@atb/modules/mobility';
import {findReferenceDataById} from '@atb/modules/configuration';
import {
  EarnedBonusPointsSectionItem,
  useBonusAmountEarnedQuery,
  useIsBonusActiveForUser,
} from '../bonus';
import {useFareContractBookingSegments} from './use-fare-contract-booking-segments';
import {BookingSummary} from '@atb/components/booking-summary';
import {CarnetFooter} from './carnet/CarnetFooter';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import type {MapFilterType} from '@atb/modules/map';

type Props = {
  now: number;
  fareContract: FareContractType;
  isStatic?: boolean;
  onPressDetails?: () => void;
  onNavigateToBonusScreen: () => void;
  onNavigateToPurchaseFlow?: (
    supplementProductSelection: PurchaseSelectionType,
  ) => void;
  onNavigateToMap?: (initialFilters: MapFilterType) => void;
  testID?: string;
};

export const FareContractView: React.FC<Props> = ({
  now,
  fareContract,
  isStatic,
  onPressDetails,
  onNavigateToBonusScreen,
  onNavigateToPurchaseFlow,
  onNavigateToMap,
  testID,
}) => {
  const {abtCustomerId: currentUserId} = useAuthContext();
  const {isInspectable} = useMobileTokenContext();

  const {t} = useTranslation();

  const styles = useStyles();

  const {validityStatus} = getFareContractInfo(
    now,
    fareContract,
    currentUserId,
  );

  const firstTravelRight = fareContract.travelRights[0];
  const {data: preassignedFareProducts} = useGetFareProductsQuery();
  const preassignedFareProduct = findReferenceDataById(
    preassignedFareProducts,
    firstTravelRight.fareProductRef,
  );
  const {benefits} = useOperatorBenefitsForFareProduct(
    firstTravelRight.fareProductRef,
    getSingleUserProfileRef(fareContract.travelRights),
  );
  const bookingSegments = useFareContractBookingSegments(
    firstTravelRight?.datedServiceJourneys?.[0],
  );

  const shouldShowBundlingInfo =
    benefits && benefits.length > 0 && validityStatus === 'valid';

  const isBonusActiveForUser = useIsBonusActiveForUser();

  const isReceived =
    isSentOrReceivedFareContract(fareContract) &&
    fareContract.purchasedBy != currentUserId;

  const shouldGetBonusAmountEarned =
    (validityStatus === 'valid' || validityStatus === 'upcoming') &&
    isBonusActiveForUser &&
    !isReceived;

  const shouldShowBookingSummary =
    preassignedFareProduct?.isBookingEnabled && !!bookingSegments.length;

  const {data: bonusAmountEarned} = useBonusAmountEarnedQuery(
    fareContract.orderId,
    !shouldGetBonusAmountEarned,
  );
  const {data: schoolCarnetInfo} = useSchoolCarnetInfoQuery(
    fareContract,
    validityStatus,
  );

  const accesses = getAccesses(fareContract);

  const isCancelled = validityStatus === 'cancelled';

  return (
    <Section testID={testID}>
      {hasShmoBookingId(fareContract) ? (
        <FareContractShmoHeaderSectionItem
          fareContract={fareContract}
          now={now}
        />
      ) : (
        <GenericSectionItem style={styles.header}>
          <WithValidityLine fc={fareContract} now={now}>
            <ProductName fc={fareContract} />
            <ValidityTime fc={fareContract} now={now} />
            <Description fc={fareContract} />
          </WithValidityLine>
        </GenericSectionItem>
      )}

      {hasShmoBookingId(fareContract) ? (
        !isCancelled && (
          <ShmoTripDetailsSectionItem
            startDateTime={fareContract.travelRights[0].startDateTime}
            endDateTime={fareContract.travelRights[0].endDateTime}
            totalAmount={fareContract.totalAmount}
            currency="NOK" // not supported for fc yet
            withHeader={true}
          />
        )
      ) : (
        <TravelInfoSectionItem
          fc={fareContract}
          now={now}
          onNavigateToPurchaseFlow={onNavigateToPurchaseFlow}
        />
      )}

      {accesses && (
        <GenericSectionItem>
          <CarnetFooter
            validityStatus={validityStatus}
            fareContract={fareContract}
          />
        </GenericSectionItem>
      )}

      {shouldShowBundlingInfo &&
        benefits.map((b) => (
          <MobilityBenefitSectionItem
            benefit={b}
            key={b.operatorId}
            onNavigateToMap={onNavigateToMap}
            showDescription={false}
          />
        ))}

      {shouldGetBonusAmountEarned && !!bonusAmountEarned?.amount && (
        <EarnedBonusPointsSectionItem
          amount={bonusAmountEarned.amount}
          navigateToBonusScreen={onNavigateToBonusScreen}
        />
      )}

      {shouldShowBookingSummary && (
        <GenericSectionItem>
          <BookingSummary segments={bookingSegments} compact={true} />
        </GenericSectionItem>
      )}

      {isCanBeConsumedNowFareContract(
        fareContract,
        now,
        currentUserId,
        schoolCarnetInfo,
      ) && (
        <ConsumeCarnetSectionitem
          fareContractId={fareContract.id}
          fareProductType={preassignedFareProduct?.type}
        />
      )}

      {!isStatic && (
        <LinkSectionItem
          text={t(
            validityStatus === 'valid' && isInspectable
              ? FareContractTexts.detailsLink.valid
              : FareContractTexts.detailsLink.notValid,
          )}
          onPress={onPressDetails}
          testID={testID + 'Details'}
        />
      )}
    </Section>
  );
};

const useStyles = StyleSheet.createThemeHook(() => ({
  header: {
    paddingVertical: 0,
    borderWidth: 0,
  },
}));
