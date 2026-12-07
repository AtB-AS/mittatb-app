import React from 'react';
import {StyleProp, ViewStyle} from 'react-native';
import {ExternalLink as ExternalLinkIcon} from '@atb/assets/svg/mono-icons/navigation';
import {NativeTouchable} from '@atb/components/native-touchable';
import {ThemeText} from '@atb/components/text';
import {ThemeIcon} from '@atb/components/theme-icon';
import {useAnalyticsContext} from '@atb/modules/analytics';
import {openInAppBrowser} from '@atb/modules/in-app-browser';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {dictionary, useTranslation} from '@atb/translations';

type Props = {
  text: string;
  url: string;
  /** Stretch to full width, with the icon aligned to the end */
  expanded?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export const ExternalLink = ({
  text,
  url,
  expanded = false,
  style,
  testID,
}: Props) => {
  const styles = useStyles();
  const {theme} = useThemeContext();
  const {t} = useTranslation();
  const {logEvent} = useAnalyticsContext();
  const color = theme.color.foreground.emphasis.interactive;

  return (
    <NativeTouchable
      variant="borderless"
      onPress={() => {
        logEvent('External link', 'Link opened', {url});
        openInAppBrowser(url);
      }}
      style={[styles.container, expanded && styles.expanded, style]}
      accessibilityRole="link"
      accessibilityHint={t(dictionary.appNavigation.a11yHintForExternalContent)}
      testID={testID}
    >
      <ThemeText
        typography="body__m__underline"
        color={color}
        style={styles.text}
      >
        {text}
      </ThemeText>
      <ThemeIcon svg={ExternalLinkIcon} color={color} />
    </NativeTouchable>
  );
};

const useStyles = StyleSheet.createThemeHook((theme) => ({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.small,
  },
  expanded: {
    alignSelf: 'stretch',
    justifyContent: 'space-between',
  },
  text: {
    flexShrink: 1,
  },
}));
