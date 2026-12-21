import React, {useCallback, useState} from 'react';
import {getTextForLanguage, useTranslation} from '@atb/translations';
import {StyleSheet} from '@atb/theme';
import {
  MobilityTexts,
  ShmoWarnings,
} from '@atb/translations/screens/subscreens/MobilityTexts';
import {
  formatReopensAt,
  getVehicleTypeName,
  isBicycleFormFactor,
  isVehicleNotAvailableError,
} from '../../utils';
import {useMapVehicle} from '../../use-map-vehicle';
import {Linking, View} from 'react-native';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {Button} from '@atb/components/button';
import {ChevronRight} from '@atb/assets/svg/mono-icons/navigation';
import {
  FormFactor,
  PropulsionType,
} from '@atb/api/types/generated/mobility-types_v2';
import {useDoOnceOnItemReceived} from '../../use-do-once-on-item-received';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {VehicleCard} from '../VehicleCard';
import {ShmoActionButton} from '../ShmoActionButton';
import {useOperators} from '../../use-operators';
import {useShmoRequirements} from '../../use-shmo-requirements';
import {Section} from '@atb/components/sections';
import {
  PaymentSelectionSectionItem,
  useSelectedShmoPaymentMethod,
} from '@atb/modules/payment';
import {
  BottomSheetHeaderType,
  MapBottomSheet,
} from '@atb/components/bottom-sheet';
import {ShmoHelpParams} from '@atb/stacks-hierarchy';
import {
  ActionButtonType,
  BonusOffer,
  PreReq,
  PreReqType,
  Vehicle,
} from '@atb/api/types/mobility';
import {PriceAndBenefitCard} from '../PriceAndBenefitCard';
import {Loading} from '@atb/components/loading';
import {SupportButton} from '../SupportButton';
import {AppSwitchActionButton} from '@atb/modules/mobility';
import {TransportationIconBox} from '@atb/components/icon-box';
import {BrandingImage} from '../BrandingImage';
import {getTransportModeAndSubMode} from '../../utils';
import {
  PayWithBonusPointsCheckbox,
  useBonusProductById,
  useIsBonusActiveForUser,
} from '@atb/modules/bonus';
import {useAnalyticsContext} from '@atb/modules/analytics';
import type {BenefitType} from '@atb/api/types/benefit';
import type {NavigateToPricingDetails} from '../../types';
import {
  useVehicleAppSwitchMutation,
  VehicleAppSwitchVariables,
} from '../../queries/use-vehicle-app-switch-mutation';
import {showAppMissingAlert} from '../../show-app-missing-alert';
import {useMapContext} from '@atb/modules/map';
import {VehicleImage} from '../VehicleImage';

type Props = {
  selectPaymentMethod: () => void;
  onClose: () => void;
  onReportParkingViolation: () => void;
  onVehicleReceived?: (vehicle: Vehicle) => void;
  startOnboardingCallback: (formFactor: FormFactor, preReqs?: PreReq[]) => void;
  locationArrowOnPress: () => void;
  navigateToSupport: (params: ShmoHelpParams) => void;
  navigateToLogin: () => void;
  navigateToScanQrCode: () => void;
  navigateToPricingDetails: NavigateToPricingDetails;
};

export const VehicleSheet = ({
  selectPaymentMethod,
  onClose,
  onReportParkingViolation,
  onVehicleReceived,
  startOnboardingCallback,
  locationArrowOnPress,
  navigateToSupport,
  navigateToLogin,
  navigateToScanQrCode,
  navigateToPricingDetails,
}: Props) => {
  const {t, language} = useTranslation();
  const styles = useStyles();
  const {mapState} = useMapContext();

  const {
    vehicle,
    isLoading,
    isError,
    error,
    operatorId,
    operatorName,
    rentalAppUri,
    appStoreUri,
  } = useMapVehicle();

  const vehicleId = mapState.isStationBasedBooking ? undefined : vehicle?.id;

  const formFactor = vehicle?.vehicleType.formFactor ?? FormFactor.Other;
  const propulsionType = vehicle?.vehicleType.propulsionType;
  const isBicycle = isBicycleFormFactor(formFactor);
  const isElectric =
    propulsionType === PropulsionType.Electric ||
    propulsionType === PropulsionType.ElectricAssist;
  const isCar = formFactor === FormFactor.Car;

  const vehicleTypeName = vehicle
    ? getVehicleTypeName(vehicle.vehicleType, language, t)
    : undefined;

  const operator = useOperators().byId(operatorId);
  const operatorLogoUrl = operator?.brandAssets?.brandImageUrl;

  const {mode, subMode} = getTransportModeAndSubMode(
    formFactor,
    propulsionType,
  );

  const preReqs =
    vehicle?.actionButton?.type === ActionButtonType.START_TRIP
      ? vehicle.actionButton.preReqs
      : undefined;
  const {
    isLoading: shmoReqIsLoading,
    hasBlockers,
    hasPaymentMethodPreReq,
    requirements,
  } = useShmoRequirements(preReqs, formFactor);
  const selectedPaymentMethod = useSelectedShmoPaymentMethod(
    hasPaymentMethodPreReq,
  );

  const openingHoursBlocking = requirements.find(
    (req) => req.requirementCode === PreReqType.OPENING_HOURS,
  )?.isBlocking;
  const openingHoursPreReq = preReqs?.find(
    (preReq) => preReq.type === PreReqType.OPENING_HOURS,
  );
  const openingTime = openingHoursPreReq?.openingTime
    ? formatReopensAt(openingHoursPreReq.openingTime, language, t)
    : undefined;

  useDoOnceOnItemReceived(onVehicleReceived, vehicle);

  const {isParkingViolationsReportingEnabled} = useFeatureTogglesContext();

  const isBonusActiveForUser = useIsBonusActiveForUser();
  const bonusOffer = vehicle?.bonusOffer ?? undefined;
  const selectedBonusProductId = bonusOffer?.bonusProductId;
  // The checkbox needs the full product (paymentDescription/productType), which
  // the server offer doesn't carry, so resolve it by id from active products.
  const bonusProduct = useBonusProductById(selectedBonusProductId);
  const {logEvent} = useAnalyticsContext();
  const [payWithBonusPoints, setPayWithBonusPoints] = useState(false);

  const {
    mutateAsync: getVehicleAppSwitch,
    isPending: isAppSwitchPending,
    error: appSwitchError,
    variables: appSwitchVariables,
  } = useVehicleAppSwitchMutation();
  // The sheet stays open when another vehicle is selected on the map. Only show an
  // app-switch error for the selected vehicle, but keep the pending state across
  // vehicles so a second app switch can't start while the first is running.
  const isAppSwitchForSelectedVehicle =
    appSwitchVariables?.vehicleId === vehicleId &&
    appSwitchVariables?.vehicleTypeId === mapState.vehicleTypeId &&
    appSwitchVariables?.stationId === mapState.stationId;

  const actionButton = vehicle?.actionButton ?? undefined;
  const actionButtonUrl =
    actionButton?.type === ActionButtonType.APP_SWITCH
      ? actionButton.url
      : undefined;

  const onAppSwitchPress = useCallback(async () => {
    let appSwitchUrl = '';
    if (!!actionButtonUrl && !payWithBonusPoints) {
      appSwitchUrl = actionButtonUrl;
      logEvent('Mobility', 'Open operator app with direct url', {
        operatorId,
        appSwitchUrl,
      });
    } else {
      const vehicleAppSwitchVariables: VehicleAppSwitchVariables = {
        vehicleId,
        vehicleTypeId: mapState.vehicleTypeId,
        stationId: mapState.stationId,
        bonusProductId: payWithBonusPoints ? selectedBonusProductId : undefined,
      };
      const vehicleAppSwitch = await getVehicleAppSwitch(
        vehicleAppSwitchVariables,
      );
      const logEventVariables = {
        operatorId,
        payWithBonusPoints,
        vehicleAppSwitchVariables,
      };
      if (vehicleAppSwitch === null) {
        logEvent('Mobility', 'Failed to open operator app', logEventVariables);
        return;
      }
      appSwitchUrl = vehicleAppSwitch.url;
      logEvent(
        'Mobility',
        'Open operator app with url from app switch endpoint',
        logEventVariables,
      );
    }
    await Linking.openURL(appSwitchUrl).catch(() =>
      showAppMissingAlert(operatorName, appStoreUri ?? undefined),
    );
    if (payWithBonusPoints) setPayWithBonusPoints(false);
  }, [
    operatorId,
    payWithBonusPoints,
    actionButtonUrl,
    logEvent,
    vehicleId,
    mapState.vehicleTypeId,
    mapState.stationId,
    selectedBonusProductId,
    getVehicleAppSwitch,
    operatorName,
    appStoreUri,
  ]);

  const showVehicleCard = !isCar && isElectric;

  const showParkingViolation =
    !isBicycle && isParkingViolationsReportingEnabled;

  return (
    <MapBottomSheet
      canMinimize={true}
      closeCallback={onClose}
      enablePanDownToClose={false}
      closeOnBackdropPress={false}
      allowBackgroundTouch={true}
      enableDynamicSizing={true}
      heading={vehicleTypeName}
      subText={vehicle ? operatorName : undefined}
      bottomSheetHeaderType={BottomSheetHeaderType.Close}
      logoIcon={
        !vehicle ? null : (
          <BrandingImage
            logoUrl={operatorLogoUrl}
            logoSize={28}
            rounded={true}
            fallback={
              <TransportationIconBox
                mode={mode}
                subMode={subMode}
                rounded={true}
              />
            }
          />
        )
      }
      locationArrowOnPress={locationArrowOnPress}
      navigateToScanQrCode={navigateToScanQrCode}
    >
      {(isLoading || shmoReqIsLoading) && (
        <View
          style={styles.loading}
          accessibilityRole="progressbar"
          accessibilityLiveRegion="polite"
        >
          <Loading size="large" />
        </View>
      )}
      {!isLoading && (isError || !vehicle) && (
        <View style={styles.messageInfo}>
          <MessageInfoBox
            type="error"
            message={t(
              isVehicleNotAvailableError(error)
                ? ShmoWarnings.vehicleUnavailable
                : MobilityTexts.loadingFailed,
            )}
          />
        </View>
      )}

      {!isLoading && !shmoReqIsLoading && !isError && vehicle && (
        <View style={styles.container}>
          <View style={styles.vehicleContent}>
            {openingHoursBlocking && (
              <MessageInfoBox
                type="info"
                message={t(
                  ShmoWarnings.operatorClosed(operatorName, openingTime),
                )}
              />
            )}
            {!!vehicle.vehicleType.vehicleImage && (
              <VehicleImage
                uri={vehicle.vehicleType.vehicleImage}
                formFactor={formFactor}
                propulsionType={vehicle.vehicleType.propulsionType}
                size="large"
              />
            )}
            {showVehicleCard && (
              <VehicleCard
                currentFuelPercent={vehicle.currentFuelPercent}
                currentRangeMeters={vehicle.currentRangeMeters}
                formFactor={formFactor}
              />
            )}

            <PriceAndBenefitCard
              pricingPlan={vehicle.pricingPlan}
              benefit={getDisplayedBenefit({
                payWithBonusPoints,
                vehicle,
                bonusOffer,
              })}
              // A car booked in the operator's own app shows its price there.
              showPricing={
                !(isCar && actionButton?.type === ActionButtonType.APP_SWITCH)
              }
              onNavigatePricingDetails={navigateToPricingDetails}
            />
          </View>

          {isBonusActiveForUser && !!bonusProduct && (
            <PayWithBonusPointsCheckbox
              bonusProduct={bonusProduct}
              operatorName={operatorName}
              isChecked={payWithBonusPoints}
              onPress={() => setPayWithBonusPoints((prev) => !prev)}
            />
          )}

          {actionButton?.type === ActionButtonType.START_TRIP && operatorId ? (
            <>
              <ShmoActionButton
                onStartOnboarding={() =>
                  startOnboardingCallback(formFactor, preReqs)
                }
                loginCallback={navigateToLogin}
                vehicleId={vehicle.id}
                operatorId={operatorId}
                paymentMethod={selectedPaymentMethod}
                bonusProductId={
                  payWithBonusPoints ? selectedBonusProductId : undefined
                }
                formFactor={formFactor}
              />
              <View style={styles.helpButtons}>
                {selectedPaymentMethod && !hasBlockers && (
                  <Section>
                    <PaymentSelectionSectionItem
                      paymentMethod={selectedPaymentMethod}
                      onPress={selectPaymentMethod}
                    />
                  </Section>
                )}

                <SupportButton
                  navigateToSupport={() => {
                    navigateToSupport({
                      operatorId,
                      formFactor,
                      systemId: vehicle.system.id,
                      /* A station based booking has no real vehicle: its id is
                         synthesised from the station and vehicle type, which is what
                         the support screens resolve it by. */
                      ...(vehicleId
                        ? {vehicleId, vehicleTypeId: vehicle?.vehicleType.id}
                        : {
                            stationId: mapState.stationId,
                            vehicleTypeId: mapState.vehicleTypeId,
                          }),
                    });
                  }}
                />
              </View>
            </>
          ) : (
            actionButton?.type === ActionButtonType.APP_SWITCH && (
              <View style={styles.appSwitchActionButtons}>
                {rentalAppUri && (
                  <AppSwitchActionButton
                    label={
                      payWithBonusPoints
                        ? t(
                            MobilityTexts.operatorAppSwitchWithBonusPointsButton(
                              operatorName,
                            ),
                          )
                        : (getTextForLanguage(actionButton.label, language) ??
                          t(
                            MobilityTexts.operatorAppSwitchButton(operatorName),
                          ))
                    }
                    onPress={onAppSwitchPress}
                    isLoading={isAppSwitchPending}
                    error={
                      isAppSwitchForSelectedVehicle ? appSwitchError : null
                    }
                  />
                )}
                {showParkingViolation && (
                  <Button
                    surfaceColor="accent"
                    expanded={true}
                    text={t(MobilityTexts.reportParkingViolation)}
                    mode="secondary"
                    onPress={onReportParkingViolation}
                    rightIcon={{svg: ChevronRight}}
                  />
                )}
              </View>
            )
          )}
        </View>
      )}
    </MapBottomSheet>
  );
};

/**
 * Resolves which benefit drives the price display. Benefit and bonus offer never
 * stack: the server benefit applies by default, and choosing to pay with bonus
 * points overrides it with the bonus offer's price adjustments.
 */
const getDisplayedBenefit = ({
  payWithBonusPoints,
  vehicle,
  bonusOffer,
}: {
  payWithBonusPoints: boolean;
  vehicle: Vehicle;
  bonusOffer: BonusOffer | undefined;
}): BenefitType | undefined => {
  if (!payWithBonusPoints) return vehicle.benefit ?? undefined;

  return {
    title: [],
    description: [],
    priceAdjustments: bonusOffer?.priceAdjustments ?? [],
  };
};

const useStyles = StyleSheet.createThemeHook((theme) => {
  return {
    container: {
      paddingHorizontal: theme.spacing.medium,
      paddingBottom: theme.spacing.medium,
      gap: theme.spacing.large,
    },
    vehicleContent: {
      gap: theme.spacing.large,
    },
    loading: {
      marginBottom: theme.spacing.medium,
    },
    messageInfo: {
      paddingBottom: theme.spacing.medium,
    },
    helpButtons: {
      gap: theme.spacing.medium,
    },
    appSwitchActionButtons: {
      gap: theme.spacing.medium,
    },
  };
});
