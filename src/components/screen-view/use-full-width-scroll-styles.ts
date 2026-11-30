import {StyleSheet} from '@atb/theme';

/**
 * Styles for horizontal scroll views inside `FullScreenView` content, which
 * is padded with the part of the safe area padding that exceeds spacing
 * medium. Apply `scrollView` to the scroll view so it spans the full width,
 * and `scrollViewContent` to its content container so the content is still
 * aligned with the rest of the screen content.
 */
export const useFullWidthScrollStyles = StyleSheet.createThemeHook(
  (theme, {left, right}) => ({
    scrollView: {
      marginLeft: -(left - theme.spacing.medium),
      marginRight: -(right - theme.spacing.medium),
    },
    scrollViewContent: {
      paddingLeft: left,
      paddingRight: right,
    },
  }),
);
