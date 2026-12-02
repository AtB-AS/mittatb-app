import {StyleSheet, useThemeContext} from '@atb/theme';
import {
  View,
  KeyboardAvoidingView,
  RefreshControl,
  RefreshControlProps,
  Platform,
} from 'react-native';
import {ScrollView} from 'react-native-gesture-handler';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
// eslint-disable-next-line rulesdir/navigation-only-in-screens
import {BottomTabBarHeightContext} from '@react-navigation/bottom-tabs';
import {ScreenHeader, ScreenHeaderProps} from '../screen-header';
import * as React from 'react';
import {Ref, useContext, useState} from 'react';
import {FullScreenFooter} from '../screen-footer';
import {ContrastColor} from '@atb/theme/colors';
import {useAccessibilityContext} from '@atb/modules/accessibility';
import {useLayout} from '@atb/utils/use-layout';

type Props = {
  headerProps: Omit<ScreenHeaderProps, 'showBorder' | 'textOpacity'>;
  /**
   * JSX content that will be displayed between header and children, and will
   * disappear when scrolling.
   */
  headerContent?: (focusRef?: Ref<any>) => React.ReactNode;
  /**
   * When `headerContent` is set, the header text will appear gradually as the
   * user scrolls. If `titleAlwaysVisible` is true, it will make the header text
   * always visible instead.
   */
  titleAlwaysVisible?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  refreshControlProps?: RefreshControlProps;
  contentColor?: ContrastColor;
  avoidKeyboard?: boolean;
  testID?: string;
  /**
   * The ref for the header to focus on load and navigation changes.
   *
   * Must explicitly be undefined if header is not going to be focused.
   * E.g. if the header is not going to be visible, or content will be focused instead.
   */
  focusRef: Ref<any> | undefined;
};

export function FullScreenView(props: Props) {
  const styles = useStyles();
  const {bottom} = useSafeAreaInsets();
  const {theme} = useThemeContext();
  const backgroundColor = (
    props.contentColor ?? theme.color.background.neutral[1]
  ).background;

  const {isScreenReaderEnabled} = useAccessibilityContext();
  const {onLayout, height: headerContentHeight} = useLayout();

  const titleShouldAnimate =
    props.titleAlwaysVisible || isScreenReaderEnabled
      ? false
      : !!props.headerContent;
  const [opacity, setOpacity] = useState(titleShouldAnimate ? 0 : 1);
  const [isScrolled, setIsScrolled] = useState(false);

  const handleScroll = (offsetY: number) => {
    setIsScrolled(offsetY > 0);
    if (!titleShouldAnimate || headerContentHeight <= 0) return;
    const scrolledFraction = offsetY / headerContentHeight;
    if (scrolledFraction < 0.5) {
      setOpacity(0);
    } else {
      setOpacity(Math.min((scrolledFraction - 0.5) * 2, 1));
    }
  };

  // Checks if there is a bottom tab bar on the current screen. If there isn't,
  // we need to handle safe area inset for the bottom of the screen.
  const hasTabBar = useContext(BottomTabBarHeightContext) !== undefined;
  const bottomInset = props.footer || hasTabBar ? 0 : bottom;

  const contentComponent = (
    <ScrollView
      scrollEventThrottle={16}
      refreshControl={
        props.refreshControlProps ? (
          <RefreshControl {...props.refreshControlProps} />
        ) : undefined
      }
      onScroll={(event) => handleScroll(event.nativeEvent.contentOffset.y)}
      contentContainerStyle={[styles.content, {paddingBottom: bottomInset}]}
      style={{
        backgroundColor: props.headerContent
          ? backgroundColor
          : props.contentColor?.background,
      }}
    >
      {props.headerContent && (
        <View onLayout={onLayout} style={styles.headerContent}>
          {props.headerContent(
            !props.titleAlwaysVisible ? props.focusRef : undefined,
          )}
        </View>
      )}
      {props.children}
    </ScrollView>
  );

  return (
    <>
      <View
        style={{backgroundColor}}
        testID={props.testID ? `${props.testID}` : ''}
      >
        <ScreenHeader
          {...props.headerProps}
          showBorder={isScrolled}
          textOpacity={opacity}
          focusRef={isScreenReaderEnabled ? props.focusRef : undefined}
        />
      </View>

      {props.avoidKeyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'android' ? undefined : 'padding'}
          style={{flex: 1}}
        >
          {contentComponent}
        </KeyboardAvoidingView>
      ) : (
        contentComponent
      )}
      {!!props.footer && (
        <FullScreenFooter footerColor={backgroundColor}>
          {props.footer}
        </FullScreenFooter>
      )}
    </>
  );
}

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  content: {
    flexGrow: 1,
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
  headerContent: {
    paddingBottom: theme.spacing.medium,
  },
}));
