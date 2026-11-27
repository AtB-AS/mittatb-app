import {getHorizontalMargins, useThemeContext} from '@atb/theme';
import {useMemo} from 'react';
import {ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

export function useControlPositionsStyle(extraPaddingBottom = false) {
  const insets = useSafeAreaInsets();
  const {top, bottom} = insets;
  const {theme} = useThemeContext();
  const {left, right} = getHorizontalMargins(theme, insets);

  return useMemo<{
    [key in
      | 'backArrowContainer'
      | 'mapButtonsContainer'
      | 'mapButtonsContainerRight'
      | 'topRightContainer']: ViewStyle;
  }>(
    () => ({
      backArrowContainer: {
        position: 'absolute',
        top: top + theme.spacing.medium,
        left,
      },

      mapButtonsContainer: {
        position: 'absolute',
        bottom: (extraPaddingBottom ? bottom : 0) + theme.spacing.medium,
      },

      mapButtonsContainerRight: {
        right,
      },

      topRightContainer: {
        position: 'absolute',
        top: top + theme.spacing.xSmall,
        right,
      },
    }),
    [top, theme.spacing, left, right, extraPaddingBottom, bottom],
  );
}
