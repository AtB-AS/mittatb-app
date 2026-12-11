import {EdgeInsets, useSafeAreaInsets} from 'react-native-safe-area-context';
import {useThemeContext} from './ThemeContext';

export type SafeAreaPadding = EdgeInsets;

/**
 * The padding between the screen edges and the screen content. Never smaller
 * than the safe area insets, so content stays clear of notches, display
 * cutouts, home indicators and side navigation bars.
 *
 * For larger padding, add the rest on top, e.g. `left + theme.spacing.small`
 * for padding that would otherwise be `theme.spacing.large`.
 */
export const useSafeAreaPadding = (): SafeAreaPadding => {
  const {theme} = useThemeContext();
  const insets = useSafeAreaInsets();
  return {
    top: Math.max(insets.top, theme.spacing.xLarge),
    bottom: Math.max(insets.bottom, theme.spacing.medium),
    left: Math.max(insets.left, theme.spacing.medium),
    right: Math.max(insets.right, theme.spacing.medium),
  };
};
