import {StyleSheet} from '@atb/theme';
import {
  useFareContracts,
  useGetFareProductsQuery,
  useTicketingContext,
  type PreReservation,
} from '@atb/modules/ticketing';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {
  FareContractAndReservationsList,
  useAnnounceNewValidFareContract,
} from '@atb/modules/fare-contracts';
import {useTranslation, TicketingTexts, dictionary} from '@atb/translations';
import {useAnalyticsContext} from '@atb/modules/analytics';
import {useTimeContext} from '@atb/modules/time';
import {LinkSectionItem, Section} from '@atb/components/sections';
import {TicketTabNavScreenProps} from './navigation-types';
import {RefreshControl} from 'react-native-gesture-handler';
import {AnimatedGestureHandlerScrollView} from '@atb/components/animated-gesture-handler-scroll-view';
import {useTabScrollHandler} from './Ticketing_TicketTabNavStack';
import {TravelTokenBox} from '@atb/components/travel-token-box';
import {ThemedTicketTilted} from '@atb/theme/ThemedAssets';
import {useQueryClient} from '@tanstack/react-query';
import {SCHOOL_CARNET_QUERY_KEY} from '@atb/modules/ticketing';
import {useNestedProfileScreenParams} from '@atb/utils/use-nested-profile-screen-params';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import type {MapFilterType} from '@atb/modules/map';
import {useIsFocusedAndActive} from '@atb/utils/use-is-focused-and-active';
import {ONE_SECOND_MS} from '@atb/utils/durations';
import {useManualRefreshControlProps} from '@atb/utils/use-manual-refresh-props';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {useNeedsRefreshStore} from '@atb/modules/ticketing';
import type {TripPattern} from '@atb/api/types/trips';
import {useTripPatternInfo} from '@atb/screen-components/travel-card';

type Props =
  TicketTabNavScreenProps<'TicketTabNav_AvailableFareContractsTabScreen'>;

export const TicketTabNav_AvailableFareContractsTabScreen = ({
  navigation,
  route,
}: Props) => {
  const isFocused = useIsFocusedAndActive();
  const {reservations} = useTicketingContext();
  const {serverNow} = useTimeContext(
    isFocused ? ONE_SECOND_MS : ONE_SECOND_MS * 10,
  );
  const analytics = useAnalyticsContext();
  const queryClient = useQueryClient();

  const {
    fareContracts: availableFareContracts,
    refetch: refetchAvailableFareContracts,
    isFetching: isFetchingAvailableFareContracts,
    isError: isErrorAvailableFareContracts,
  } = useFareContracts({availability: 'available'}, serverNow);
  const {refetch: refetchPreassignedFareProducts} = useGetFareProductsQuery();

  const styles = useStyles();
  const {t} = useTranslation();
  const {scrollHandler} = useTabScrollHandler(1);

  useAnnounceNewValidFareContract({
    fareContracts: availableFareContracts,
    now: serverNow,
    isFocused: isFocused,
  });

  const onPressChangeButton = () =>
    navigation.navigate('Root_SelectTravelTokenScreen');

  const bonusScreenParams = useNestedProfileScreenParams('Profile_BonusScreen');

  const navigateToBonusScreen = useCallback(() => {
    navigation.navigate('Root_TabNavigatorStack', bonusScreenParams);
  }, [navigation, bonusScreenParams]);

  const navigateToBookingPurchaseFlow = useCallback(
    (selection: PurchaseSelectionType) => {
      if (selection) {
        navigation.navigate('Root_PurchaseOverviewScreen', {selection});
      }
    },
    [navigation],
  );

  const navigateToMap = useCallback(
    (initialFilters: MapFilterType) => {
      navigation.navigate('Root_TabNavigatorStack', {
        screen: 'TabNav_MapStack',
        params: {
          screen: 'Map_RootScreen',
          params: {initialFilters},
        },
      });
    },
    [navigation],
  );

  const refreshTickets = route.params?.refreshTickets;
  useEffect(() => {
    if (refreshTickets) {
      refetchAvailableFareContracts();
      navigation.setParams({refreshTickets: undefined});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTickets, navigation]);

  const [showTransferCodeSuccess, setShowTransferCodeSuccess] = useState(false);
  const showTransferCodeSuccessParam = route.params?.showTransferCodeSuccess;
  useEffect(() => {
    if (showTransferCodeSuccessParam) {
      setShowTransferCodeSuccess(true);
      navigation.setParams({showTransferCodeSuccess: undefined});
    }
  }, [showTransferCodeSuccessParam, navigation]);

  const [savedTripPattern, setSavedTripPattern] = useState<TripPattern>();
  const savedTripPatternParam = route.params?.savedTripPattern;
  useEffect(() => {
    if (savedTripPatternParam) {
      setSavedTripPattern(savedTripPatternParam);
      navigation.setParams({savedTripPattern: undefined});
    }
  }, [savedTripPatternParam, navigation]);
  const dismissSavedTrip = useCallback(
    () => setSavedTripPattern(undefined),
    [],
  );

  useEffect(() => {
    if (!savedTripPattern) return;
    return navigation.addListener('blur', dismissSavedTrip);
  }, [savedTripPattern, dismissSavedTrip, navigation]);

  const [preReservation, setPreReservation] = useState<PreReservation>();
  const preReservationParam = route.params?.preReservation;
  useEffect(() => {
    if (preReservationParam) {
      setPreReservation({...preReservationParam, created: new Date()});
      navigation.setParams({preReservation: undefined});
    }
  }, [preReservationParam, navigation]);

  const isPreReservationReceived =
    !!preReservation &&
    [...reservations, ...availableFareContracts].some(
      (r) => r.orderId === preReservation.orderId,
    );
  useEffect(() => {
    if (isPreReservationReceived) setPreReservation(undefined);
  }, [isPreReservationReceived]);

  useEffect(() => {
    if (!showTransferCodeSuccess) return;
    const timeout = setTimeout(
      () => setShowTransferCodeSuccess(false),
      10 * ONE_SECOND_MS,
    );
    return () => clearTimeout(timeout);
  }, [showTransferCodeSuccess]);

  const onRefresh = () => {
    refetchAvailableFareContracts();
    refetchPreassignedFareProducts();
    queryClient.invalidateQueries({
      queryKey: [SCHOOL_CARNET_QUERY_KEY],
    });
    analytics.logEvent('Ticketing', 'Pull to refresh tickets', {
      reservationsCount: reservations.length,
      availableFareContractsCount: availableFareContracts.length,
    });
  };
  const refreshControlProps = useManualRefreshControlProps({
    onRefresh,
    refreshing: isFetchingAvailableFareContracts,
  });
  const needsRefresh = useNeedsRefreshStore((state) => state.needsRefresh);

  return (
    <View style={styles.container}>
      <AnimatedGestureHandlerScrollView
        contentContainerStyle={styles.content}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl {...refreshControlProps} />}
        testID="availableFCScrollView"
      >
        {savedTripPattern && (
          <TripSavedMessageInfoBox
            tripPattern={savedTripPattern}
            onDismiss={dismissSavedTrip}
          />
        )}
        {showTransferCodeSuccess && (
          <MessageInfoBox
            type="valid"
            message={t(TicketingTexts.transferCode.successMessage)}
            onDismiss={() => setShowTransferCodeSuccess(false)}
          />
        )}
        <TravelTokenBox
          showIfThisDevice={false}
          alwaysShowErrors={false}
          onPressChangeButton={onPressChangeButton}
        />
        {isErrorAvailableFareContracts &&
          needsRefresh &&
          !isFetchingAvailableFareContracts && (
            <MessageInfoBox
              message={t(
                TicketingTexts.availableFareProductsAndReservationsTab
                  .loadError,
              )}
              type="error"
              onPressConfig={{
                action: onRefresh,
                text: t(dictionary.retry),
              }}
            />
          )}
        <FareContractAndReservationsList
          reservations={reservations}
          preReservation={isPreReservationReceived ? undefined : preReservation}
          fareContracts={availableFareContracts}
          now={serverNow}
          onNavigateToBonusScreen={navigateToBonusScreen}
          onNavigateToPurchaseFlow={navigateToBookingPurchaseFlow}
          onNavigateToMap={navigateToMap}
          onPressFareContract={(fareContractId) =>
            navigation.navigate('Root_FareContractDetailsScreen', {
              fareContractId,
              transitionOverride: 'slide-from-right',
            })
          }
          emptyStateConfig={{
            title: t(
              TicketingTexts.availableFareProductsAndReservationsTab
                .noActiveTicketsTitle,
            ),
            details: t(
              TicketingTexts.availableFareProductsAndReservationsTab
                .noActiveTicketsDetails,
            ),
            illustrationComponent: <ThemedTicketTilted height={84} />,
          }}
        />
        <Section>
          <LinkSectionItem
            text={t(TicketingTexts.purchaseHistory.title)}
            accessibility={{
              accessibilityHint: t(TicketingTexts.purchaseHistory.titleA11y),
            }}
            testID="historicTicketsButton"
            onPress={() =>
              navigation.navigate('Ticketing_PurchaseHistoryScreen')
            }
          />
        </Section>
      </AnimatedGestureHandlerScrollView>
    </View>
  );
};

// Memoized so it skips the screen's once-per-second `serverNow` re-renders.
const TripSavedMessageInfoBox = React.memo(
  ({
    tripPattern,
    onDismiss,
  }: {
    tripPattern: TripPattern;
    onDismiss: () => void;
  }) => {
    const {t} = useTranslation();
    const {fromName, toName} = useTripPatternInfo(tripPattern);
    return (
      <MessageInfoBox
        type="valid"
        title={t(TicketingTexts.tripSaved.title)}
        message={t(TicketingTexts.tripSaved.message(fromName, toName))}
        onDismiss={onDismiss}
        a11yLiveRegion="polite"
      />
    );
  },
);

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    flex: 1,
    backgroundColor: theme.color.background.neutral[1].background,
  },
  content: {
    padding: theme.spacing.medium,
    paddingLeft: left,
    paddingRight: right,
    rowGap: theme.spacing.large,
  },
}));
