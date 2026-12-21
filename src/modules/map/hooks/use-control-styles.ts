import {useSafeAreaPadding, useThemeContext} from '@atb/theme';
import {useMemo} from 'react';
import {ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

export function useControlPositionsStyle(extraPaddingBottom = false) {
  const {bottom} = useSafeAreaInsets();
  const {top, left, right} = useSafeAreaPadding();
  const {theme} = useThemeContext();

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
        top,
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
        top,
        right,
      },
    }),
    [top, theme.spacing, extraPaddingBottom, bottom, left, right],
  );
}
