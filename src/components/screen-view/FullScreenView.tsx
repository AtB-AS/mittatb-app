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
  handleScroll?: (scrollPercentage: number) => void;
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

type PropsWithHeaderContent = Props & Required<Pick<Props, 'headerContent'>>;

export function FullScreenView(props: Props) {
  const {bottom} = useSafeAreaInsets();
  const {theme} = useThemeContext();
  const backgroundColor = (
    props.contentColor ?? theme.color.background.neutral[1]
  ).background;

  const {isScreenReaderEnabled} = useAccessibilityContext();

  const titleShouldAnimate =
    props.titleAlwaysVisible || isScreenReaderEnabled
      ? false
      : !!props.headerContent;
  const [opacity, setOpacity] = useState(titleShouldAnimate ? 0 : 1);
  const [isScrolled, setIsScrolled] = useState(false);

  const handleScroll = (scrollPercentage: number) => {
    if (!titleShouldAnimate) return;
    if (scrollPercentage < 50) {
      setOpacity(0);
    } else {
      setOpacity(((scrollPercentage - 50) * 2) / 100);
    }
  };

  // Checks if there is a bottom tab bar on the current screen. If there isn't,
  // we need to handle safe area inset for the bottom of the screen.
  const hasTabBar = useContext(BottomTabBarHeightContext) !== undefined;
  const bottomInset = props.footer || hasTabBar ? 0 : bottom;

  const showBorder = isScrolled;

  const contentComponent = hasHeaderContent(props) ? (
    <ChildrenWithHeaderContent
      {...props}
      handleScroll={handleScroll}
      headerColor={backgroundColor}
      contentColor={props.contentColor}
      onScrolledChange={setIsScrolled}
      bottomInset={bottomInset}
    />
  ) : (
    <ChildrenInNormalScrollView
      {...props}
      contentColor={props.contentColor}
      onScrolledChange={setIsScrolled}
      bottomInset={bottomInset}
    />
  );

  return (
    <>
      <View
        style={{backgroundColor}}
        testID={props.testID ? `${props.testID}` : ''}
      >
        <ScreenHeader
          {...props.headerProps}
          showBorder={showBorder}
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

const hasHeaderContent = (props: Props): props is PropsWithHeaderContent =>
  !!props.headerContent;

const ChildrenWithHeaderContent = ({
  headerContent,
  refreshControlProps,
  children,
  headerColor,
  contentColor,
  handleScroll,
  titleAlwaysVisible,
  focusRef,
  onScrolledChange,
  bottomInset,
}: PropsWithHeaderContent & {
  headerColor: string;
  contentColor?: ContrastColor;
  handleScroll: (scrollPercentage: number) => void;
  onScrolledChange: (isScrolled: boolean) => void;
  bottomInset: number;
}) => {
  const styles = useStyles();
  const {onLayout, height: headerHeight} = useLayout();
  const headerHeightRef = React.useRef(headerHeight);
  const isScrolledRef = React.useRef(false);

  React.useEffect(() => {
    headerHeightRef.current = headerHeight;
  }, [headerHeight]);

  const childrenBackgroundColor = contentColor?.background;

  return (
    <View style={{flex: 1, backgroundColor: headerColor}}>
      <ScrollView
        scrollEventThrottle={16}
        refreshControl={
          refreshControlProps ? (
            <RefreshControl {...refreshControlProps} />
          ) : undefined
        }
        onScroll={(event) => {
          const offsetY = event.nativeEvent.contentOffset.y;
          const scrolled = offsetY > 0;
          if (scrolled !== isScrolledRef.current) {
            isScrolledRef.current = scrolled;
            onScrolledChange(scrolled);
          }
          if (headerHeightRef.current > 0) {
            handleScroll((offsetY / headerHeightRef.current) * 100);
          }
        }}
        contentContainerStyle={{flexGrow: 1, paddingBottom: bottomInset}}
      >
        <View onLayout={onLayout} style={{backgroundColor: headerColor}}>
          <View style={styles.childrenContainer}>
            {headerContent(!titleAlwaysVisible ? focusRef : undefined)}
          </View>
        </View>
        {childrenBackgroundColor ? (
          <View
            style={[
              styles.childrenContent,
              {backgroundColor: childrenBackgroundColor},
            ]}
          >
            {children}
          </View>
        ) : (
          <View style={styles.childrenContent}>{children}</View>
        )}
      </ScrollView>
    </View>
  );
};

const ChildrenInNormalScrollView = ({
  refreshControlProps,
  children,
  contentColor,
  onScrolledChange,
  bottomInset,
}: Props & {
  contentColor?: ContrastColor;
  onScrolledChange: (isScrolled: boolean) => void;
  bottomInset: number;
}) => {
  const styles = useStyles();
  const backgroundColor = contentColor?.background;
  const isScrolledRef = React.useRef(false);

  return (
    <ScrollView
      scrollEventThrottle={16}
      refreshControl={
        refreshControlProps ? (
          <RefreshControl {...refreshControlProps} />
        ) : undefined
      }
      onScroll={(event) => {
        const scrolled = event.nativeEvent.contentOffset.y > 0;
        if (scrolled !== isScrolledRef.current) {
          isScrolledRef.current = scrolled;
          onScrolledChange(scrolled);
        }
      }}
      contentContainerStyle={[
        styles.childrenContent,
        {paddingBottom: bottomInset},
      ]}
      style={{backgroundColor}}
    >
      {children}
    </ScrollView>
  );
};

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => {
  return {
    headerContainer: {
      paddingHorizontal: theme.spacing.medium,
    },
    childrenContainer: {
      paddingBottom: theme.spacing.medium,
      paddingLeft: left - theme.spacing.medium,
      paddingRight: right - theme.spacing.medium,
    },
    childrenContent: {
      flexGrow: 1,
      paddingLeft: left - theme.spacing.medium,
      paddingRight: right - theme.spacing.medium,
    },
  };
});
