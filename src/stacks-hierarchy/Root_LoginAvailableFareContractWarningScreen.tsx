import {FullScreenHeader} from '@atb/components/screen-header';
import {useIsLoginOptionsScreenEnabled} from '@atb/stacks-hierarchy/use-is-login-options-screen-enabled';
import {StyleSheet, Theme, useThemeContext} from '@atb/theme';
import {LoginTexts, useTranslation} from '@atb/translations';
import React, {useCallback} from 'react';
import {ScrollView, View} from 'react-native';
import {Button} from '@atb/components/button';
import {ThemeText} from '@atb/components/text';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import {useFareContracts, useTicketingContext} from '@atb/modules/ticketing';
import {RootStackScreenProps} from '@atb/stacks-hierarchy/navigation-types';
import {useTimeContext} from '@atb/modules/time';
import {FullScreenFooter} from '@atb/components/screen-footer';
import {FareContractOrReservation} from '@atb/modules/fare-contracts';
import {useNestedProfileScreenParams} from '@atb/utils/use-nested-profile-screen-params';
import type {PurchaseSelectionType} from '@atb/modules/purchase-selection';
import {useIsFocusedAndActive} from '@atb/utils/use-is-focused-and-active';
import {ONE_MINUTE_MS, ONE_SECOND_MS} from '@atb/utils/durations';

const getThemeColor = (theme: Theme) => theme.color.background.neutral[1];

type Props =
  RootStackScreenProps<'Root_LoginAvailableFareContractWarningScreen'>;

export const Root_LoginAvailableFareContractWarningScreen = ({
  navigation,
}: Props) => {
  const isFocused = useIsFocusedAndActive();
  const isLoginOptionsScreenEnabled = useIsLoginOptionsScreenEnabled();
  const {t} = useTranslation();
  const styles = useStyles();
  const {theme} = useThemeContext();
  const themeColor = getThemeColor(theme);
  const focusRef = useFocusOnLoad(navigation);
  const {reservations} = useTicketingContext();
  const {serverNow} = useTimeContext(
    isFocused ? ONE_SECOND_MS * 5 : ONE_MINUTE_MS,
  );
  const {fareContracts: availableFareContracts} = useFareContracts(
    {availability: 'available'},
    serverNow,
  );
  const firstAvailableFc = availableFareContracts[0];
  const onNext = async () => {
    if (isLoginOptionsScreenEnabled) {
      navigation.navigate('Root_LoginOptionsScreen', {
        showGoBack: true,
      });
    } else {
      navigation.navigate('Root_LoginPhoneInputScreen', {
        transitionOverride: 'slide-from-bottom',
      });
    }
  };

  const bonusScreenParams = useNestedProfileScreenParams('Profile_BonusScreen');

  const onNavigateToBonusScreen = useCallback(() => {
    navigation.navigate('Root_TabNavigatorStack', bonusScreenParams);
  }, [navigation, bonusScreenParams]);

  const onNavigateToBookingPurchaseFlow = useCallback(
    (selection: PurchaseSelectionType) => {
      if (selection) {
        navigation.navigate('Root_PurchaseOverviewScreen', {selection});
      }
    },
    [navigation],
  );
  return (
    <View style={styles.container}>
      <FullScreenHeader
        leftButton={{type: 'back'}}
        showBorder={false}
        title={t(LoginTexts.availableFareContractPrompt.header)}
      />

      <ScrollView centerContent={true} contentContainerStyle={styles.mainView}>
        <View accessible={true} accessibilityRole="header" ref={focusRef}>
          <ThemeText
            typography="heading__xl"
            style={styles.title}
            color={themeColor}
          >
            {t(LoginTexts.availableFareContractPrompt.title)}
          </ThemeText>
        </View>
        <View accessible={true}>
          <ThemeText
            style={styles.description}
            color={themeColor}
            isMarkdown={true}
          >
            {reservations.length > 0 && !firstAvailableFc
              ? t(LoginTexts.availableFareContractPrompt.ticketReservationBody)
              : t(LoginTexts.availableFareContractPrompt.body)}
          </ThemeText>
        </View>
        <View style={styles.fareContract}>
          {(firstAvailableFc || reservations.length > 0) && (
            <FareContractOrReservation
              fcOrReservation={firstAvailableFc || reservations[0]}
              isStatic={true}
              onPressFareContract={() => {}}
              now={serverNow}
              index={0}
              onNavigateToBonusScreen={onNavigateToBonusScreen}
              onNavigateToPurchaseFlow={onNavigateToBookingPurchaseFlow}
            />
          )}
        </View>
      </ScrollView>
      <FullScreenFooter>
        <Button
          expanded={true}
          surfaceColor="error"
          onPress={onNext}
          text={t(LoginTexts.availableFareContractPrompt.logInAndDeleteButton)}
          style={styles.logInAndDeleteButton}
        />
        <Button
          surfaceColor="accent"
          expanded={true}
          onPress={navigation.goBack}
          text={t(LoginTexts.availableFareContractPrompt.cancelButton)}
        />
      </FullScreenFooter>
    </View>
  );
};

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    backgroundColor: getThemeColor(theme).background,
    flex: 1,
  },
  mainView: {
    padding: theme.spacing.large,
    paddingLeft: left + theme.spacing.small,
    paddingRight: right + theme.spacing.small,
  },
  title: {
    textAlign: 'center',
    marginVertical: theme.spacing.medium,
  },
  description: {
    marginVertical: theme.spacing.medium,
    textAlign: 'center',
  },
  fareContract: {
    marginTop: theme.spacing.large,
    marginHorizontal: theme.spacing.medium,
    opacity: 0.6,
    pointerEvents: 'none',
  },
  logInAndDeleteButton: {
    marginBottom: theme.spacing.medium,
  },
}));
