import {type ColorValue, Platform, StatusBarProps} from 'react-native';
import {APP_ORG} from '@env';

import {
  ContrastColor,
  createExtendedThemes,
  createTextTypeStyles,
  createThemesFor,
  SurfaceColorName,
  TextColor,
  ThemeVariant,
} from '@atb-as/theme';
import {AppOrgs} from '../../types/app-orgs';

export type {
  Mode,
  TextColor,
  ContrastColor,
  TextNames,
  SurfaceColorName,
  TransportColors,
} from '@atb-as/theme';

export type Statuses = Extract<
  SurfaceColorName,
  'valid' | 'info' | 'warning' | 'error'
>;

export {textNames} from '@atb-as/theme';

const appOrgToThemeVariant = (appOrg: AppOrgs): ThemeVariant => {
  switch (appOrg) {
    case 'nfk':
      return ThemeVariant.Nfk;
    case 'fram':
      return ThemeVariant.FRAM;
    case 'troms':
      return ThemeVariant.Troms;
    case 'atb':
    default:
      return ThemeVariant.AtB;
  }
};

const mainThemes = createThemesFor(appOrgToThemeVariant(APP_ORG));

const androidOrIos = Platform.OS === 'android' ? 'android' : 'ios';
export const textTypeStyles = createTextTypeStyles(androidOrIos);

export const tripLegDetail = {
  labelWidth: 80,
  decorationContainerWidth: 20,
  decorationLineEndWidth: 12,
  decorationLineWidth: 4,
  decorationLineInset: 16,
};

type AppThemeExtension = {
  statusBarStyle: StatusBarProps['barStyle'];
  tripLegDetail: typeof tripLegDetail;

  typography: typeof textTypeStyles;
};

export const themes = createExtendedThemes<AppThemeExtension>(mainThemes, {
  light: {
    tripLegDetail,
    statusBarStyle: 'dark-content',

    typography: textTypeStyles,
  },
  dark: {
    tripLegDetail,
    statusBarStyle: 'light-content',

    typography: textTypeStyles,
  },
});

export const isSurfaceColor = (
  color: unknown,
  theme: Theme,
): color is SurfaceColorName =>
  Object.keys(theme.color.surface).includes(color as string);
export const isTextColor = (color: unknown, theme: Theme): color is TextColor =>
  Object.keys(theme.color.foreground.dynamic).includes(color as string);

export type Themes = typeof themes;
export type Theme = Themes['light'];
export type ForegroundType = keyof ContrastColor['foreground'];

/**
 * Resolve a color value from the polymorphic color type used by ThemeText and
 * ThemeIcon. The resolution priority is:
 *
 * 1. ContrastColor object → foreground[type]
 * 2. SurfaceColorName string ("info", "neutral", …) → surface[x].strong.background
 * 3. TextColor string ("primary", "secondary", "disabled") → foreground.dynamic
 * 4. Raw ColorValue → passthrough
 * 5. undefined → foreground.dynamic.primary
 */
export function resolveColorValue(
  color: ContrastColor | SurfaceColorName | TextColor | ColorValue | undefined,
  type: ForegroundType,
  theme: Theme,
): string {
  if (typeof color === 'object') {
    return color.foreground[type];
  } else if (isSurfaceColor(color, theme)) {
    return theme.color.surface[color].strong.background;
  } else if (isTextColor(color, theme) || color === undefined) {
    return theme.color.foreground.dynamic[color ?? type];
  } else {
    if (typeof color === 'string' && !color.startsWith('#')) {
      console.warn(
        `[resolveColorValue] Expected hex color, got: "${String(color)}"`,
      );
    }
    return color as string;
  }
}
