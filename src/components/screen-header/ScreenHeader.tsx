import {LayoutChangeEvent, LayoutRectangle, View} from 'react-native';
import React, {Ref, useMemo, useState} from 'react';
import {StyleSheet, useThemeContext} from '@atb/theme';
import {HeaderButton, HeaderButtonProps} from './HeaderButton';
import {GlobalMessage} from '@atb/modules/global-messages';
import {GlobalMessageContextEnum} from '@atb/modules/global-messages';
import {ThemeText} from '@atb/components/text';

export type LeftButtonProps = HeaderButtonProps & {
  type: 'back';
};

export type RightButtonProps =
  | (HeaderButtonProps & {
      type: 'close';
    })
  | (HeaderButtonProps & {
      type: 'cancel';
    })
  | (HeaderButtonProps & {
      type: 'info';
      onPress: () => void;
    })
  | (HeaderButtonProps & {
      type: 'custom';
      onPress: () => void;
      text: string;
      svg: ({fill}: {fill: string}) => React.JSX.Element;
    });

export type ScreenHeaderProps = {
  leftButton?: LeftButtonProps;
  rightButton?: RightButtonProps;
  title?: string;
  titleA11yLabel?: string;
  /**
   * For specifying the alert context for alerts that should be shown in this
   * header. If no context is specified then no alerts are shown.
   */
  globalMessageContext?: GlobalMessageContextEnum;
  textOpacity?: number;
  focusRef?: Ref<any>;
  showBorder?: boolean;
};

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  titleA11yLabel,
  globalMessageContext,
  leftButton,
  rightButton,
  textOpacity = 1,
  focusRef,
  showBorder = true,
}) => {
  const styles = useStyles();
  const {theme} = useThemeContext();

  const {buttonsHeight, buttonsTopOffset, setLayoutFor} = useHeaderLayouts();

  const borderBottomColor =
    showBorder && !!textOpacity
      ? theme.color.surface.neutral.subtle.background
      : 'transparent';

  const leftIcon = leftButton ? (
    <HeaderButton {...leftButton} testID="lhb" />
  ) : (
    <View />
  );
  const rightIcon = rightButton ? (
    <HeaderButton {...rightButton} testID="rhb" />
  ) : (
    <View />
  );

  return (
    <View style={styles.container}>
      <View
        accessibilityLabel={titleA11yLabel}
        accessible={!!title && !!textOpacity}
        importantForAccessibility={!!title ? 'yes' : 'no-hide-descendants'}
        accessibilityRole="header"
        style={[
          styles.headerTitle,
          {
            // Make space for absolute positioned buttons in case they are offset below title
            marginBottom: theme.spacing.medium + buttonsTopOffset,
          },
        ]}
        onLayout={setLayoutFor('container')}
        ref={focusRef}
      >
        <View style={{opacity: textOpacity}}>
          <ThemeText
            accessible={false}
            onLayout={setLayoutFor('title')}
            typography="body__m__strong"
          >
            {title && textOpacity > 0 ? title : '\u00a0'}
          </ThemeText>
        </View>
      </View>

      <View
        style={[
          styles.buttons,
          {
            top: theme.spacing.medium + buttonsTopOffset,
            height: buttonsHeight,
          },
        ]}
      >
        <View onLayout={setLayoutFor('leftButton')}>{leftIcon}</View>
        <View onLayout={setLayoutFor('rightButton')}>{rightIcon}</View>
      </View>
      {globalMessageContext && (
        <GlobalMessage
          globalMessageContext={globalMessageContext}
          style={styles.globalMessageBox}
        />
      )}
      <View
        pointerEvents="none"
        style={[styles.border, {backgroundColor: borderBottomColor}]}
      />
    </View>
  );
};

const useStyles = StyleSheet.createThemeHook(
  (theme, _insets, _dimensions, {left, right}) => ({
    container: {
      paddingTop: theme.spacing.medium,
      // Make space for the absolute positioned border
      paddingBottom: theme.border.width.slim,
    },
    headerTitle: {alignItems: 'center'},
    buttons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'absolute',
      left: 0,
      right: 0,
    },
    // Let the border span the full width, outside the horizontal margins
    border: {
      position: 'absolute',
      bottom: 0,
      left: -left,
      right: -right,
      height: theme.border.width.slim,
    },
    globalMessageBox: {
      marginBottom: theme.spacing.medium,
    },
  }),
);

type HeaderLayouts = {
  container?: LayoutRectangle;
  title?: LayoutRectangle;
  leftButton?: LayoutRectangle;
  rightButton?: LayoutRectangle;
};

/**
 * Hook for deciding buttons top offset and height, based on the layout of the
 * header components. If one of the left or right button overlaps with the
 * header title, the buttons should be rendered below the header title.
 */
const useHeaderLayouts = () => {
  const [headerLayouts, setHeaderLayouts] = useState<HeaderLayouts>({});
  const setLayoutFor =
    (element: keyof HeaderLayouts) =>
    ({nativeEvent: {layout}}: LayoutChangeEvent) => {
      setHeaderLayouts((prev) => ({...prev, [element]: layout}));
    };

  const buttonsOnOwnLine = useMemo(() => {
    const {container, title, leftButton, rightButton} = headerLayouts;
    if (!container || !title || !leftButton || !rightButton) {
      return false;
    }

    const leftButtonVisibleWidth = leftButton.height ? leftButton.width : 0;
    const rightButtonVisibleWidth = rightButton.height ? rightButton.width : 0;
    const widestButtonWidth = Math.max(
      leftButtonVisibleWidth,
      rightButtonVisibleWidth,
    );
    const buttonsAndTitleWidth = title.width + widestButtonWidth * 2;
    const containerWidth = container.width;
    return buttonsAndTitleWidth > containerWidth - 10;
  }, [headerLayouts]);

  const buttonsHeight = headerLayouts.container?.height || 0;
  const buttonsTopOffset = buttonsOnOwnLine ? buttonsHeight : 0;

  return {
    buttonsTopOffset,
    buttonsHeight,
    setLayoutFor,
  };
};
