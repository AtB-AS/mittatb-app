import {MessageInfoBox} from '@atb/components/message-info-box';
import {getReferenceDataName} from '@atb/modules/configuration';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {
  dictionary,
  getTextForLanguage,
  PurchaseOverviewTexts,
  useTranslation,
} from '@atb/translations';
import React, {useEffect, useRef} from 'react';
import {ScrollView, View} from 'react-native';
import {isEqual, omit} from 'lodash';
import {ProductSelection} from './components/ProductSelection';
import {StartTimeSelection} from './components/StartTimeSelection';
import {DepartureTimeInfo} from './components/DepartureTimeInfo';
import {Summary} from './components/Summary';
import {TravellerSelection} from './components/TravellerSelection';
import {type OfferError, useOfferState} from './use-offer-state';
import {
  type RootStackParamList,
  RootStackScreenProps,
} from '@atb/stacks-hierarchy';
import {useAnalyticsContext} from '@atb/modules/analytics';
import {FromToSelection} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen/components/FromToSelection';
import {GlobalMessage} from '@atb/modules/global-messages';
import {GlobalMessageContextEnum} from '@atb/modules/global-messages';
import {useFocusRefs} from '@atb/utils/use-focus-refs';
import {
  FullScreenView,
  useFullWidthScrollStyles,
} from '@atb/components/screen-view';
import {Snackbar, useSnackbar} from '@atb/components/snackbar';
import {ThemeIcon} from '@atb/components/theme-icon';
import {FareProductHeader} from '@atb/stacks-hierarchy/Root_PurchaseOverviewScreen/components/FareProductHeader';
import {Root_PurchaseConfirmationScreenParams} from '@atb/stacks-hierarchy/Root_PurchaseConfirmationScreen';
import {useProductAlternatives} from '@atb/modules/ticketing';
import {
  usePaymentAgreementAnalyticsProperties,
  usePreloadPaymentAgreements,
} from '@atb/modules/payment';
import {useOtherDeviceIsInspectableWarning} from '@atb/modules/fare-contracts';
import {useParamAsState} from '@atb/utils/use-param-as-state';
import {
  type ForcedSelectionChange,
  type PurchaseSelectionType,
  usePurchaseSelectionBuilder,
} from '@atb/modules/purchase-selection';
import {useBookingTrips} from '@atb/modules/booking';
import {isValidSelection} from '@atb/modules/booking';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import {statusTypeToIcon} from '@atb/utils/status-type-to-icon';
import {getNonFreeLegs} from '@atb/screen-components/travel-details-screens';

type PurchaseOverviewError = OfferError | {type: 'booking-error'};
type Props = RootStackScreenProps<'Root_PurchaseOverviewScreen'>;

const sameTrip = (selection: PurchaseSelectionType) =>
  omit(selection, [
    'userProfilesWithCount',
    'supplementProductsWithCount',
    'isOnBehalfOf',
  ]);

export const Root_PurchaseOverviewScreen: React.FC<Props> = ({
  navigation,
  route: {params},
}) => {
  const focusRef = useFocusOnLoad(navigation);
  const styles = useStyles();
  const fullWidthScrollStyles = useFullWidthScrollStyles();
  const {t, language} = useTranslation();
  const {themeName} = useThemeContext();

  const builder = usePurchaseSelectionBuilder();
  const [selection, setSelection] = useParamAsState(params.selection);
  const {snackbarProps, showSnackbar, hideSnackbar} = useSnackbar();

  const initialSelectionRef = useRef(params.selection);
  const isTripSelectionEdited = !isEqual(
    sameTrip(selection),
    sameTrip(initialSelectionRef.current),
  );

  const isFree = params.selection.stopPlaces?.to?.isFree || false;
  usePreloadPaymentAgreements(!isFree);
  const paymentAgreementAnalyticsProperties =
    usePaymentAgreementAnalyticsProperties();

  const preassignedFareProductAlternatives = useProductAlternatives(selection);
  const inspectableTokenWarningText = useOtherDeviceIsInspectableWarning();

  const analytics = useAnalyticsContext();

  const {zoneSelectionMode} = selection.fareProductTypeConfig.configuration;

  // Boat tickets bought from a trip in travel search have a fixed departure,
  // which is shown (read-only) as long as the trip itself is not edited. A
  // booking product without preselected legs still lets the user choose the
  // departure in the next step, so it's not fixed and not shown.
  const tripDepartureTime =
    params.mode === 'TravelSearch' &&
    zoneSelectionMode === 'multiple-stop-harbor' &&
    !isTripSelectionEdited &&
    (!selection.preassignedFareProduct.isBookingEnabled ||
      selection.legs.length > 0) &&
    params.tripPattern
      ? getNonFreeLegs(params.tripPattern.legs)[0]?.aimedStartTime
      : undefined;

  const {
    isSearchingOffer,
    error: offerError,
    originalPrice,
    totalPrice,
    refreshOffer,
    userProfilesWithCountAndOffer,
    supplementProductsWithCountAndOffer,
  } = useOfferState({
    preassignedFareProductAlternatives,
    selection,
    // A seat reservation for an existing ticket can't be priced before a
    // departure is chosen, so the search is made on the confirmation screen.
    enabled: !selection.originFareContract || selection.legs.length > 0,
  });

  const firstUserProfilesProductRef =
    userProfilesWithCountAndOffer[0]?.offer?.fareProduct;
  const firstBaggageProductRef =
    supplementProductsWithCountAndOffer[0]?.offer?.supplementProducts[0]?.id;

  const preassignedFareProduct =
    preassignedFareProductAlternatives.find(
      (p) => p.id === firstUserProfilesProductRef || firstBaggageProductRef,
    ) ?? preassignedFareProductAlternatives[0];

  const rootPurchaseConfirmationScreenParams: Root_PurchaseConfirmationScreenParams =
    {
      selection: {
        ...selection,
        preassignedFareProduct,
      },
      mode: params.mode,
      tripAnalytics: params.tripAnalytics,
    };

  const handleTicketInfoButtonPress = () => {
    const parameters: RootStackParamList['Root_TicketInformationScreen'] = {
      preassignedFareProductId: preassignedFareProduct.id,
      userProfilesWithCountAndOffer: userProfilesWithCountAndOffer,
      transitionOverride: 'slide-from-right',
    };
    analytics.logEvent(
      'Ticketing',
      'Ticket information button clicked',
      parameters,
    );
    navigation.navigate('Root_TicketInformationScreen', parameters);
  };

  useEffect(() => {
    if (params?.refreshOffer) {
      refreshOffer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.refreshOffer]);

  const closeModal = () => navigation.pop();

  const focusRefs = useFocusRefs(params.onFocusElement);

  const userTypeStrings = userProfilesWithCountAndOffer
    .filter((u) => u.count > 0)
    .map((u) => u.userTypeString);

  const {isBookingRequired, isError: isBookingError} = useBookingTrips({
    selection,
  });

  // When the trip's legs are already known (e.g. an express boat booking trip
  // coming from travel search), the departure is already chosen, so skip the
  // Root_TripSelectionScreen step and go straight to payment.
  const hasPreselectedLegs = selection.legs.length > 0;

  const canProceed = (() => {
    const hasOffer =
      (selection.userProfilesWithCount.some((u) => u.count) &&
        userProfilesWithCountAndOffer.some((u) => u.count)) ||
      (selection.supplementProductsWithCount.some((sp) => sp.count) &&
        supplementProductsWithCountAndOffer.some((sp) => sp.count));

    return (
      hasOffer ||
      (isBookingRequired && !isBookingError && isValidSelection(selection))
    );
  })();

  const error: PurchaseOverviewError | undefined = (() => {
    if (!isBookingRequired) {
      return offerError;
    }
    if (
      offerError &&
      isBookingRequired &&
      !isBookingError &&
      !hasPreselectedLegs
    ) {
      return undefined; // Do not display the error from the offer if we have trips that require booking
    }
    if (isBookingError) return {type: 'booking-error'};
    return offerError;
  })();

  const onPressBuy = () => {
    if (isBookingRequired && !hasPreselectedLegs) {
      navigation.push('Root_TripSelectionScreen', {
        ...rootPurchaseConfirmationScreenParams,
      });
      return;
    }
    if (selection.isOnBehalfOf) {
      navigation.navigate(
        'Root_ChooseTicketRecipientScreen',
        rootPurchaseConfirmationScreenParams,
      );
      return;
    }
    const confirmationParams: Root_PurchaseConfirmationScreenParams = {
      ...rootPurchaseConfirmationScreenParams,
      tripPattern: isTripSelectionEdited ? undefined : params.tripPattern,
    };
    navigation.navigate('Root_PurchaseConfirmationScreen', confirmationParams);
  };

  const showForcedChangeSnackbar = (forcedChanges: ForcedSelectionChange[]) => {
    const items = forcedChanges.map((c) =>
      t(PurchaseOverviewTexts.productSelection.forcedChange.items[c]),
    );
    const conjunction = t(dictionary.listConcatWord);
    const list =
      items.length === 1
        ? items[0]
        : `${items.slice(0, -1).join(', ')} ${conjunction} ${items.at(-1)}`;
    showSnackbar({
      content: {
        iconNode: <ThemeIcon svg={statusTypeToIcon('info', true, themeName)} />,
        title: t(
          PurchaseOverviewTexts.productSelection.forcedChange.title(list),
        ),
        description: t(
          PurchaseOverviewTexts.productSelection.forcedChange.message(list),
        ),
      },
      position: 'top',
      isDismissable: true,
    });
  };

  const summaryButtonText = () => {
    if (isBookingRequired && !hasPreselectedLegs) {
      return t(PurchaseOverviewTexts.summary.button.selectDeparture);
    }
    if (selection.isOnBehalfOf) {
      return t(PurchaseOverviewTexts.summary.button.sendToOthers);
    }
    return t(PurchaseOverviewTexts.summary.button.payment);
  };

  return (
    <>
      <FullScreenView
        focusRef={focusRef}
        headerProps={{
          title: getTextForLanguage(
            selection.fareProductTypeConfig.name,
            language,
          ),
          leftButton: {
            type: 'back',
            onPress: closeModal,
          },
          globalMessageContext: GlobalMessageContextEnum.appTicketing,
        }}
        headerContent={(focusRef) => (
          <FareProductHeader
            ref={params.onFocusElement ? undefined : focusRef}
            style={styles.header}
            fareProductTypeConfig={selection.fareProductTypeConfig}
            onTicketInfoButtonPress={handleTicketInfoButtonPress}
          />
        )}
      >
        <ScrollView
          style={fullWidthScrollStyles.scrollView}
          testID="purchaseOverviewScrollView"
        >
          <View style={styles.contentContainer}>
            {params.mode === 'TravelSearch' && (
              <MessageInfoBox
                type="valid"
                message={t(PurchaseOverviewTexts.travelSearchInfo)}
              />
            )}
            {!!error &&
              (error?.type === 'not-available' ? (
                <MessageInfoBox
                  type="warning"
                  title={t(
                    PurchaseOverviewTexts.errorMessageBox.productUnavailable.title(
                      getReferenceDataName(preassignedFareProduct, language),
                    ),
                  )}
                  message={t(
                    PurchaseOverviewTexts.errorMessageBox.productUnavailable
                      .message,
                  )}
                />
              ) : (
                <MessageInfoBox
                  type="error"
                  title={t(PurchaseOverviewTexts.errorMessageBox.title)}
                  message={t(PurchaseOverviewTexts.errorMessageBox.message)}
                  onPressConfig={{
                    action: refreshOffer,
                    text: t(dictionary.retry),
                  }}
                />
              ))}

            <ProductSelection
              selection={selection}
              onProductChange={({selection: newSelection, forcedChanges}) => {
                setSelection(newSelection);
                if (forcedChanges.length > 0) {
                  showForcedChangeSnackbar(forcedChanges);
                }
              }}
              style={styles.selectionComponent}
            />

            <TravellerSelection
              selection={selection}
              onSave={(selection) => {
                setSelection(selection);
              }}
              style={styles.selectionComponent}
            />

            <FromToSelection
              selection={selection}
              style={styles.selectionComponent}
              onSelect={(selection) => {
                const {selection: newSelection} = builder
                  .fromSelection(selection)
                  .fromStopPlace(selection.stopPlaces?.from)
                  .toStopPlace(selection.stopPlaces?.to)
                  .build();
                setSelection(newSelection);
                navigation.setParams({onFocusElement: undefined});
                navigation.push(
                  zoneSelectionMode === 'multiple-stop-harbor'
                    ? 'Root_PurchaseHarborSearchScreen'
                    : 'Root_PurchaseFareZonesSearchByMapScreen',
                  {selection},
                );
              }}
              onSwap={() => {
                const {selection: newSelection} = builder
                  .fromSelection(selection)
                  .fromStopPlace(selection.stopPlaces?.to)
                  .toStopPlace(selection.stopPlaces?.from)
                  .legs([])
                  .build();
                setSelection(newSelection);
              }}
              ref={focusRefs}
            />

            {tripDepartureTime ? (
              <DepartureTimeInfo
                departureTime={tripDepartureTime}
                style={styles.selectionComponent}
              />
            ) : (
              // When booking is enabled, the next step is selecting the departure (implicitly the time)
              !selection.preassignedFareProduct.isBookingEnabled && (
                <StartTimeSelection
                  selection={selection}
                  setSelection={setSelection}
                  style={styles.selectionComponent}
                />
              )
            )}

            {isFree ? (
              <MessageInfoBox
                type="valid"
                message={t(PurchaseOverviewTexts.summary.free)}
                style={styles.isFreeMessage}
              />
            ) : (
              <View style={styles.messages}>
                {inspectableTokenWarningText && (
                  <MessageInfoBox
                    type="warning"
                    message={inspectableTokenWarningText}
                    isMarkdown={true}
                  />
                )}
                <GlobalMessage
                  globalMessageContext={
                    GlobalMessageContextEnum.appPurchaseOverview
                  }
                  ruleVariables={{
                    preassignedFareProductType: preassignedFareProduct.type,
                    fromFareZone: selection.zones?.from.id || 'none',
                    toFareZone: selection.zones?.to.id || 'none',
                    userTypes: userTypeStrings,
                  }}
                />
              </View>
            )}

            <Summary
              isLoading={
                isBookingRequired && !hasPreselectedLegs
                  ? false
                  : isSearchingOffer
              }
              isFree={isFree}
              isDisabled={!!error || !canProceed}
              originalPrice={originalPrice}
              price={
                isBookingRequired && !hasPreselectedLegs
                  ? undefined
                  : totalPrice
              }
              summaryButtonText={summaryButtonText()}
              onPressBuy={() => {
                analytics.logEvent('Ticketing', 'Purchase summary clicked', {
                  fareProduct: selection.fareProductTypeConfig.name,
                  fareZone: {
                    from: selection.zones?.from.id,
                    to: selection.zones?.to.id,
                  },
                  stopPlaces: {
                    from: selection.stopPlaces?.from?.id,
                    to: selection.stopPlaces?.to?.id,
                  },
                  userProfilesWithCount: selection.userProfilesWithCount.map(
                    (t) => ({
                      userType: t.userTypeString,
                      count: t.count,
                    }),
                  ),
                  baggageProductsWithCount:
                    selection.supplementProductsWithCount.map((sp) => ({
                      id: sp.id,
                      count: sp.count,
                    })),
                  preassignedFareProduct: {
                    id: selection.preassignedFareProduct.id,
                    name: selection.preassignedFareProduct.name.value,
                  },
                  travelDate: selection.travelDate,
                  mode: params.mode,
                  ...paymentAgreementAnalyticsProperties,
                });
                onPressBuy();
              }}
            />
          </View>
        </ScrollView>
      </FullScreenView>
      <Snackbar {...snackbarProps} onHideSnackbar={hideSnackbar} />
    </>
  );
};

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => {
  return {
    header: {
      marginHorizontal: theme.spacing.medium,
    },
    contentContainer: {
      rowGap: theme.spacing.medium,
      margin: theme.spacing.medium,
      marginLeft: left,
      marginRight: right,
    },
    isFreeMessage: {
      marginTop: theme.spacing.medium,
    },
    messages: {
      rowGap: theme.spacing.medium,
      marginTop: theme.spacing.medium,
    },
    selectionComponent: {
      rowGap: theme.spacing.medium,
    },
  };
});
