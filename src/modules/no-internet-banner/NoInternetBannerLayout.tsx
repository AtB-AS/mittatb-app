import React from 'react';
import {StatusBar, View} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {ThemeText} from '@atb/components/text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {LiveRegionWrapper} from '@atb/components/screen-reader-announcement';
import {NoInternet} from '@atb/assets/svg/mono-icons/status';
import {useTranslation} from '@atb/translations';
import NoInternetBannerTexts from '@atb/translations/components/NoInternetBanner';
import {useIsNoInternetBannerVisible} from './use-is-no-internet-banner-visible';

type Props = {
  children: React.ReactNode;
};

/**
 * Renders the no-internet banner above the children when the device has been
 * offline for a while (see `useIsNoInternetBannerVisible`). While the banner
 * is visible it covers the status bar area itself and overrides the status bar
 * style.
 *
 * The children are wrapped in a nested `SafeAreaProvider`, which measures the
 * safe area insets from its own position on screen. Below the banner the top
 * inset is therefore 0, both for `useSafeAreaInsets` and the native
 * `SafeAreaView`, which avoids double top padding.
 *
 * The component tree is kept the same whether or not the banner is visible,
 * so the children are never remounted when the banner toggles.
 */
export const NoInternetBannerLayout = ({children}: Props) => {
  const styles = useStyles();
  const {theme} = useThemeContext();
  const {t} = useTranslation();
  const isBannerVisible = useIsNoInternetBannerVisible();
  const insets = useSafeAreaInsets();
  const color = theme.color.surface.error.strong;
  const message = t(NoInternetBannerTexts.message);

  return (
    <View style={styles.container}>
      {isBannerVisible && (
        <View
          style={[
            styles.banner,
            {paddingTop: insets.top + theme.spacing.medium},
          ]}
        >
          <StatusBar
            barStyle={
              color.foreground.primary === '#ffffff'
                ? 'light-content'
                : 'dark-content'
            }
            backgroundColor={color.background}
          />
          <LiveRegionWrapper accessibilityLabel={message}>
            <View style={styles.bannerContent}>
              <ThemeIcon svg={NoInternet} color={color} size="normal" />
              <ThemeText
                typography="heading__m"
                color={color}
                style={styles.bannerText}
              >
                {message}
              </ThemeText>
            </View>
          </LiveRegionWrapper>
        </View>
      )}
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </View>
  );
};

const useStyles = StyleSheet.createThemeHook((theme) => ({
  container: {flex: 1},
  banner: {
    backgroundColor: theme.color.surface.error.strong.background,
    paddingHorizontal: theme.spacing.xLarge,
    paddingBottom: theme.spacing.medium,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.medium,
  },
  bannerText: {flexShrink: 1},
}));
