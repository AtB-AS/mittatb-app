import {EdgeInsets} from 'react-native-safe-area-context';
import {Theme} from './colors';

export type HorizontalMargins = {left: number; right: number};

/**
 * The horizontal margins between the screen edges and the screen content.
 * Never smaller than the safe area insets, so content stays clear of display
 * cutouts and side navigation bars.
 */
export const getHorizontalMargins = (
  theme: Theme,
  insets: EdgeInsets,
): HorizontalMargins => ({
  left: Math.max(insets.left, theme.spacing.medium),
  right: Math.max(insets.right, theme.spacing.medium),
});
