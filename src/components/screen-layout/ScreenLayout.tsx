import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
} from 'react';
import {View, ViewProps} from 'react-native';
import {StyleSheet} from '@atb/theme';

type ScreenLayoutProps = {children: React.ReactElement};

const ScreenBackgroundColorContext = createContext<
  ((color: string | undefined) => void) | undefined
>(undefined);

/**
 * Pads the screen with the horizontal margins. Should be set as
 * `screenLayout` on all navigators with leaf screens, so the margins are
 * applied once for all screen content.
 */
export const paddedScreenLayout = ({children}: ScreenLayoutProps) => (
  <ScreenLayout padded={true}>{children}</ScreenLayout>
);

/**
 * Opt-out of `paddedScreenLayout`, for screens rendering edge to edge (maps,
 * camera) or containing a nested navigator. Content in these screens that
 * should be inside the horizontal margins can use `HorizontalMarginsView`.
 */
export const fullWidthScreenLayout = ({children}: ScreenLayoutProps) => (
  <ScreenLayout padded={false}>{children}</ScreenLayout>
);

const ScreenLayout = ({
  padded,
  children,
}: ScreenLayoutProps & {padded: boolean}) => {
  const styles = useStyles();
  const [backgroundColor, setBackgroundColor] = useState<string>();
  return (
    <ScreenBackgroundColorContext.Provider value={setBackgroundColor}>
      <View
        style={[
          styles.screen,
          padded && styles.horizontalMargins,
          {backgroundColor},
        ]}
      >
        {children}
      </View>
    </ScreenBackgroundColorContext.Provider>
  );
};

/**
 * Sets the background color of the screen layout, which also covers the
 * horizontal margins of padded screens. Should be used by screens with
 * another background color than the default.
 */
export const useScreenBackgroundColor = (color: string | undefined) => {
  const setBackgroundColor = useContext(ScreenBackgroundColorContext);
  useLayoutEffect(() => {
    setBackgroundColor?.(color);
    return () => setBackgroundColor?.(undefined);
  }, [setBackgroundColor, color]);
};

/**
 * View with the horizontal margins as padding.
 */
export const HorizontalMarginsView = ({style, ...props}: ViewProps) => {
  const styles = useStyles();
  return <View style={[styles.horizontalMargins, style]} {...props} />;
};

/**
 * Styles for content that should span the full width, outside the
 * horizontal margins of its container, like horizontal lists. Apply
 * `container` to the outer element and `content` to the inner element (e.g.
 * `contentContainerStyle`), so the content still starts at the margins.
 */
export const useFullWidthStyles = StyleSheet.createThemeHook(
  (_theme, _insets, _dimensions, {left, right}) => ({
    container: {marginLeft: -left, marginRight: -right},
    content: {paddingLeft: left, paddingRight: right},
  }),
);

const useStyles = StyleSheet.createThemeHook(
  (_theme, _insets, _dimensions, {left, right}) => ({
    screen: {
      flex: 1,
    },
    horizontalMargins: {
      paddingLeft: left,
      paddingRight: right,
    },
  }),
);
