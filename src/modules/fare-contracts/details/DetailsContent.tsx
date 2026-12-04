import React from 'react';
import {
  isCanBeActivatedNowFareContract,
  isCanBeConsumedNowFareContract,
  isSentOrReceivedFareContract,
  useGetFareProductsQuery,
  useGetSupplementProductsQuery,
  useRefundOptionsQuery,
  useSchoolCarnetInfoQuery,
} from '@atb/modules/ticketing';
import {FareContractType, getAccesses} from '@atb-as/utils';
import {FareContractTexts, useTranslation} from '@atb/translations';
import {FareContractInfoDetailsSectionItem} from '../sections/FareContractInfoDetailsSectionItem';
import {
  getFareContractInfo,
  hasShmoBookingId,
  hasShmoOperatorId,
  mapToUserProfilesWithCount,
} from '../utils';
import {getSingleUserProfileRef} from '../get-single-user-profile-ref';
import {useMobileTokenContext} from '@atb/modules/mobile-token';
import {OrderDetailsSectionItem} from '../sections/OrderDetailsSectionItem';
import {
  GenericSectionItem,
  LinkSectionItem,
  Section,
} from '@atb/components/sections';
import {
  GlobalMessage,
  useGlobalMessagesContext,
} from '@atb/modules/global-messages';
import {GlobalMessageContextEnum} from '@atb/modules/global-messages';
import {View} from 'react-native';
import {StyleSheet} from '@atb/theme';
import {
  findReferenceDataById,
  useFirestoreConfigurationContext,
} from '@atb/modules/configuration';
import type {PreassignedFareProduct} from '@atb/modules/ticketing';
import {Barcode} from './Barcode';
import {MapFilterType} from '@atb/modules/map';
import {useAuthContext} from '@atb/modules/auth';
import {CarnetFooter} from '../carnet/CarnetFooter';
import {
  MobilityBenefitSectionItem,
  useGetOperatorsQuery,
} from '@atb/modules/mobility';
import {useOperatorBenefitsForFareProduct} from '@atb/modules/mobility';
import {ConsumeCarnetSectionitem} from '../components/ConsumeCarnetSectionitem';
import {ActivateNowSectionItem} from '../components/ActivateNowSectionItem';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {UsedAccessesSectionItem} from './UsedAccessesSectionItem';
import {ShmoTripDetailsSectionItem} from '@atb/modules/mobility';
import {FareContractHeaderSectionItem} from '../sections/FareContractHeaderSectionItem';
import {FareContractShmoHeaderSectionItem} from '../sections/FareContractShmoHeaderSectionItem';
import {isDefined} from '@atb/utils/presence';
import {
  EarnedBonusPointsSectionItem,
  useBonusAmountEarnedQuery,
  useIsBonusActiveForUser,
} from '@atb/modules/bonus';
import {
  isRelativeValidityStatus,
  useFareContractBookingSegments,
} from '@atb/modules/fare-contracts';
import {BookingSummary} from '@atb/components/booking-summary';
import {mapUniqueWithCount} from '@atb/utils/unique-with-count';
import {getBaggageProducts} from '../get-baggage-products';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import {SentOrReceivedMessageBox} from '../components/SentOrReceivedMessageBox';
import {Mail} from '@atb/assets/svg/mono-icons/profile';
import {ShmoHelpParams} from '@atb/stacks-hierarchy';
import {TicketInvalid} from '@atb/assets/svg/mono-icons/ticketing';
import {getOperatorNameById} from '@atb/api/utils';

type Props = {
  fareContract: FareContractType;
  preassignedFareProduct?: PreassignedFareProduct;
  now: number;
  onReceiptNavigate: () => void;
  onRefundNavigate: () => void;
  onSupportNavigate: (params: ShmoHelpParams) => void;
  onNavigateToMap: (initialFilters: MapFilterType) => void;
  onNavigateToBonusScreen: () => void;
  onNavigateToPurchaseFlow?: (selection: PurchaseSelectionType) => void;
  hasActiveTravelCard?: boolean;
  isSentFareContract?: boolean;
};

export const DetailsContent: React.FC<Props> = ({
  fareContract: fc,
  preassignedFareProduct,
  now,
  onReceiptNavigate,
  onRefundNavigate,
  onSupportNavigate,
  onNavigateToMap,
  onNavigateToBonusScreen,
  onNavigateToPurchaseFlow,
}) => {
  const {abtCustomerId: currentUserId} = useAuthContext();

  const {t, language} = useTranslation();
  const styles = useStyles();
  const {findGlobalMessages} = useGlobalMessagesContext();
  const {isActivateTicketNowEnabled} = useFeatureTogglesContext();
  const {data: refundOptions} = useRefundOptionsQuery(fc.orderId, fc.state);

  const {validityStatus, usedAccesses} = getFareContractInfo(
    now,
    fc,
    currentUserId,
  );

  const isSentOrReceived = isSentOrReceivedFareContract(fc);
  const isReceived = isSentOrReceived && fc.purchasedBy != currentUserId;
  const {data: preassignedFareProducts} = useGetFareProductsQuery();

  const firstTravelRight = fc.travelRights[0];
  const {userProfiles} = useFirestoreConfigurationContext();
  const {isInspectable, mobileTokenStatus} = useMobileTokenContext();
  const {benefits} = useOperatorBenefitsForFareProduct(
    preassignedFareProduct?.id,
    getSingleUserProfileRef(fc.travelRights),
  );
  const {data: operatorsData} = useGetOperatorsQuery();
  const operatorName = getOperatorNameById(
    operatorsData,
    fc?.operatorId,
    language,
  );
  const bookingSegments = useFareContractBookingSegments(
    firstTravelRight.datedServiceJourneys?.[0],
  );

  const userProfilesWithCount = mapToUserProfilesWithCount(
    fc.travelRights.map((tr) => tr.userProfileRef).filter(isDefined),
    userProfiles,
  );

  const productsInFareContract = fc.travelRights
    .map((tr) =>
      findReferenceDataById(preassignedFareProducts, tr.fareProductRef),
    )
    .filter(isDefined);

  const {data: allSupplementProducts} = useGetSupplementProductsQuery();

  const baggageProducts = getBaggageProducts(
    productsInFareContract,
    allSupplementProducts,
  );

  const baggageProductsWithCount = mapUniqueWithCount(
    baggageProducts,
    (a, b) => a.id === b.id,
  );

  const globalMessageRuleVariables = {
    fareProductType: preassignedFareProduct?.type ?? 'unknown',
    validityStatus: validityStatus,
    fareZones: firstTravelRight.fareZoneRefs ?? [],
    numberOfZones: firstTravelRight.fareZoneRefs?.length ?? 0,
    numberOfTravelRights: fc.travelRights.length,
  };
  const globalMessageCount = findGlobalMessages(
    GlobalMessageContextEnum.appFareContractDetails,
    globalMessageRuleVariables,
  ).length;

  const shouldShowBundlingInfo =
    benefits && benefits.length > 0 && validityStatus === 'valid';

  const isBonusActiveForUser = useIsBonusActiveForUser();
  const shouldShowBonusAmountEarned =
    isBonusActiveForUser &&
    !isReceived &&
    (isRelativeValidityStatus(validityStatus) || validityStatus === 'sent');

  const accesses = getAccesses(fc);

  const shouldShowBookingSummary =
    preassignedFareProduct?.isBookingEnabled && !!bookingSegments.length;

  const {data: bonusAmountEarned} = useBonusAmountEarnedQuery(
    fc.orderId,
    !isBonusActiveForUser,
  );

  const {data: schoolCarnetInfo} = useSchoolCarnetInfoQuery(fc, validityStatus);

  return (
    <Section>
      {hasShmoBookingId(fc) ? (
        <FareContractShmoHeaderSectionItem fareContract={fc} now={now} />
      ) : (
        <FareContractHeaderSectionItem fareContract={fc} now={now} />
      )}

      {hasShmoBookingId(fc) ? (
        <ShmoTripDetailsSectionItem
          startDateTime={fc.travelRights[0].startDateTime}
          endDateTime={fc.travelRights[0].endDateTime}
          totalAmount={fc.totalAmount}
          currency="NOK" // not supported for fc yet
          withHeader={true}
        />
      ) : (
        <FareContractInfoDetailsSectionItem
          fareContract={fc}
          userProfilesWithCount={userProfilesWithCount}
          baggageProductsWithCount={baggageProductsWithCount}
          status={validityStatus}
          preassignedFareProduct={preassignedFareProduct}
          onNavigateToPurchaseFlow={onNavigateToPurchaseFlow}
        />
      )}

      {isInspectable && validityStatus === 'valid' && (
        <GenericSectionItem
          style={
            mobileTokenStatus === 'staticQr'
              ? styles.enlargedWhiteBarcodePaddingView
              : undefined
          }
        >
          <Barcode validityStatus={validityStatus} fc={fc} />
        </GenericSectionItem>
      )}
      {accesses && (
        <GenericSectionItem>
          <CarnetFooter validityStatus={validityStatus} fareContract={fc} />
        </GenericSectionItem>
      )}
      {globalMessageCount > 0 && (
        <GenericSectionItem>
          <View style={styles.globalMessages}>
            <GlobalMessage
              globalMessageContext={
                GlobalMessageContextEnum.appFareContractDetails
              }
              ruleVariables={globalMessageRuleVariables}
            />
          </View>
        </GenericSectionItem>
      )}
      {isSentOrReceived && (
        <GenericSectionItem>
          <SentOrReceivedMessageBox fc={fc} />
        </GenericSectionItem>
      )}

      {shouldShowBookingSummary && (
        <GenericSectionItem>
          <BookingSummary compact={false} segments={bookingSegments} />
        </GenericSectionItem>
      )}

      {shouldShowBundlingInfo &&
        benefits.map((b) => (
          <MobilityBenefitSectionItem
            benefit={b}
            key={b.operatorId}
            onNavigateToMap={onNavigateToMap}
          />
        ))}

      {shouldShowBonusAmountEarned && !!bonusAmountEarned?.amount && (
        <EarnedBonusPointsSectionItem
          amount={bonusAmountEarned.amount}
          navigateToBonusScreen={onNavigateToBonusScreen}
        />
      )}
      {!!usedAccesses?.length && (
        <UsedAccessesSectionItem usedAccesses={usedAccesses} />
      )}

      <OrderDetailsSectionItem fareContract={fc} />

      {isCanBeConsumedNowFareContract(
        fc,
        now,
        currentUserId,
        schoolCarnetInfo,
      ) && (
        <ConsumeCarnetSectionitem
          fareContractId={fc.id}
          fareProductType={preassignedFareProduct?.type}
        />
      )}
      {isActivateTicketNowEnabled &&
        isCanBeActivatedNowFareContract(
          fc,
          now,
          currentUserId,
          preassignedFareProduct?.isBookingEnabled,
        ) && (
          <ActivateNowSectionItem
            fareContractId={fc.id}
            fareProductType={preassignedFareProduct?.type}
          />
        )}

      {hasShmoBookingId(fc) && hasShmoOperatorId(fc) && (
        <LinkSectionItem
          text={t(FareContractTexts.details.contactOperator(operatorName))}
          onPress={() => {
            if (fc?.operatorId && fc?.bookingId && fc?.formFactor) {
              onSupportNavigate({
                operatorId: fc.operatorId,
                bookingId: fc.bookingId,
                formFactor: fc.formFactor,
              });
            }
          }}
        />
      )}

      {fc.orderId && fc.version && !isReceived && (
        <LinkSectionItem
          text={t(FareContractTexts.details.askForReceipt)}
          onPress={onReceiptNavigate}
          testID="receiptButton"
          rightIcon={{svg: Mail}}
        />
      )}
      {refundOptions?.isRefundable &&
        (!refundOptions.lastRefundTime ||
          now < refundOptions.lastRefundTime.getTime()) && (
          <LinkSectionItem
            text={t(FareContractTexts.refund.refund)}
            onPress={onRefundNavigate}
            rightIcon={{svg: TicketInvalid}}
          />
        )}
    </Section>
  );
};

const useStyles = StyleSheet.createThemeHook((theme) => {
  return {
    globalMessages: {
      flex: 1,
      rowGap: theme.spacing.medium,
    },
    enlargedWhiteBarcodePaddingView: {
      backgroundColor: '#ffffff',
      paddingVertical: theme.spacing.xLarge * 2,
    },
  };
});
