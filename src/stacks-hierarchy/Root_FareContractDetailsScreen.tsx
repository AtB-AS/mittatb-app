import {useTicketInfo} from '@atb/components/screen-header';
import {
  DetailsContent,
  useAnnounceNewValidFareContract,
} from '@atb/modules/fare-contracts';
import {StyleSheet} from '@atb/theme';
import {
  FareContractTexts,
  TicketingTexts,
  useTranslation,
} from '@atb/translations';
import React, {useCallback} from 'react';
import {View} from 'react-native';
import {
  RootStackScreenProps,
  ShmoHelpParams,
} from '../stacks-hierarchy/navigation-types';
import {useTimeContext} from '@atb/modules/time';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {useAnalyticsContext} from '@atb/modules/analytics';
import {MapFilterType} from '@atb/modules/map';
import {useAuthContext} from '@atb/modules/auth';
import {ErrorBoundary} from '@atb/screen-components/error-boundary';
import {
  getSingleUserProfileRef,
  hasShmoBookingId,
} from '@atb/modules/fare-contracts';
import SvgInfo from '@atb/assets/svg/mono-icons/status/Info';
import {useNestedProfileScreenParams} from '@atb/utils/use-nested-profile-screen-params';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import {useApplePassPresentationSuppression} from '@atb/modules/native-bridges';
import {useIsFocusedAndActive} from '@atb/utils/use-is-focused-and-active';
import {ONE_MINUTE_MS, ONE_SECOND_MS} from '@atb/utils/durations';
import {FullScreenView} from '@atb/components/screen-view';

type Props = RootStackScreenProps<'Root_FareContractDetailsScreen'>;

export function Root_FareContractDetailsScreen({navigation, route}: Props) {
  const isFocused = useIsFocusedAndActive();
  const styles = useStyles();
  const {t} = useTranslation();
  const {enable_ticket_information} = useRemoteConfigContext();
  const {serverNow} = useTimeContext(
    isFocused ? ONE_SECOND_MS * 5 : ONE_MINUTE_MS,
  );
  const analytics = useAnalyticsContext();
  const {abtCustomerId: currentUserId} = useAuthContext();
  const {fareContract, preassignedFareProduct} = useTicketInfo(
    route.params.fareContractId,
  );

  useAnnounceNewValidFareContract({
    fareContracts: fareContract ? [fareContract] : [],
    now: serverNow,
    isFocused,
  });

  const isSentFareContract =
    fareContract?.customerAccountId !== fareContract?.purchasedBy &&
    fareContract?.purchasedBy === currentUserId;

  useApplePassPresentationSuppression();

  const navigateToTicketInfoScreen = () => {
    if (preassignedFareProduct) {
      analytics.logEvent('Ticketing', 'Ticket information button clicked', {
        fareProductTypeConfigType: preassignedFareProduct.type,
      });
      navigation.navigate('Root_TicketInformationScreen', {
        preassignedFareProductId: preassignedFareProduct.id,
        userProfileId: fareContract
          ? getSingleUserProfileRef(fareContract.travelRights)
          : undefined,
        transitionOverride: 'slide-from-right',
      });
    }
  };
  const onNavigateToMap = async (initialFilters: MapFilterType) => {
    navigation.popTo('Root_TabNavigatorStack', {
      screen: 'TabNav_MapStack',
      params: {
        screen: 'Map_RootScreen',
        params: {initialFilters},
      },
    });
  };
  const onReceiptNavigate = () =>
    fareContract &&
    navigation.push('Root_ReceiptScreen', {
      orderId: fareContract.orderId,
      orderVersion: fareContract.version,
      transitionOverride: 'slide-from-right',
    });

  const onRefundNavigate = () =>
    fareContract &&
    navigation.navigate('Root_RefundConfirmationScreen', {
      orderId: fareContract.orderId,
      fareProductType: preassignedFareProduct?.type,
      state: fareContract.state,
    });

  const navigateToShmoSupport = useCallback(
    (params: ShmoHelpParams) => {
      navigation.navigate('Root_ShmoHelpScreen', params);
    },
    [navigation],
  );

  const bonusScreenParams = useNestedProfileScreenParams('Profile_BonusScreen');

  const onNavigateToBonusScreen = useCallback(() => {
    navigation.navigate('Root_TabNavigatorStack', bonusScreenParams);
  }, [navigation, bonusScreenParams]);

  const onNavigateToPurchaseFlow = useCallback(
    (selection: PurchaseSelectionType) => {
      navigation.navigate('Root_PurchaseOverviewScreen', {
        selection,
      });
    },
    [navigation],
  );

  return (
    <FullScreenView
      headerProps={{
        leftButton: {type: 'back'},
        rightButton:
          enable_ticket_information && !hasShmoBookingId(fareContract)
            ? {
                type: 'custom',
                onPress: navigateToTicketInfoScreen,
                text: t(FareContractTexts.details.header.ticketInformation),
                svg: SvgInfo,
                accessibilityHint: t(
                  FareContractTexts.details.header.infoButtonA11yHint,
                ),
              }
            : undefined,

        title: t(FareContractTexts.details.header.title),
      }}
      focusRef={undefined}
    >
      <View style={styles.container}>
        {fareContract && (
          <ErrorBoundary
            message={t(
              TicketingTexts.scrollView.errorLoadingTicket(
                fareContract.orderId,
              ),
            )}
          >
            <DetailsContent
              fareContract={fareContract}
              preassignedFareProduct={preassignedFareProduct}
              now={serverNow}
              isSentFareContract={isSentFareContract}
              onReceiptNavigate={onReceiptNavigate}
              onRefundNavigate={onRefundNavigate}
              onSupportNavigate={navigateToShmoSupport}
              onNavigateToMap={onNavigateToMap}
              onNavigateToBonusScreen={onNavigateToBonusScreen}
              onNavigateToPurchaseFlow={onNavigateToPurchaseFlow}
            />
          </ErrorBoundary>
        )}
      </View>
    </FullScreenView>
  );
}

const useStyles = StyleSheet.createThemeHook((theme) => ({
  container: {
    flex: 1,
    margin: theme.spacing.medium,
  },
}));
