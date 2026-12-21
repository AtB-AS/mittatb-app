import React from 'react';
import MapboxGL from '@rnmapbox/maps';
import {Point} from 'geojson';
import {useThemeContext} from '@atb/theme';
import {useFontScale} from '@atb/utils/use-font-scale';
import {ROUTE_DOT_RADIUS} from './MapRoute';

const TEXT_SIZE = 16;
// [top, right, bottom, left]
const TEXT_PADDING = [3, 5, 3, 5];
// Height of the arrow at the bottom of the `textpin_*` sprite.
const ARROW_HEIGHT = 8;
const GAP_ABOVE_DOT = 1;

// Shift the pin up so its arrow tip sits on the line.
const TRANSLATE_Y_LINE = -(TEXT_PADDING[2] + ARROW_HEIGHT);
// Shift the pin further up so its arrow tip sits GAP_ABOVE_DOT above the dot.
const TRANSLATE_Y_DOT = TRANSLATE_Y_LINE - (ROUTE_DOT_RADIUS + GAP_ABOVE_DOT);

export const MapLabel: React.FC<{
  text: string;
  point: Point;
  id: string;
  /**
   * Where the arrow tip should point: at a route dot (offset above it) or
   * directly at the line.
   */
  pointsAt: 'dot' | 'line';
}> = ({text, point, id, pointsAt}) => {
  const {theme, themeName} = useThemeContext();
  // Translate icon and text together via paint-stage offsets to keep them
  // aligned, and cancel the sprite scaling with `iconSize` so the pin body
  // stays at its designed size while the text keeps scaling.
  const fontScale = useFontScale();
  const translateY = pointsAt === 'line' ? TRANSLATE_Y_LINE : TRANSLATE_Y_DOT;
  const shape: GeoJSON.Feature = {
    type: 'Feature',
    geometry: point,
    properties: {},
  };
  return (
    <MapboxGL.ShapeSource id={id + '-shape'} shape={shape}>
      <MapboxGL.SymbolLayer
        id={id + '-label'}
        style={{
          iconImage: 'textpin_' + themeName,
          iconSize: 1 / fontScale,
          iconTextFit: 'both',
          iconTextFitPadding: TEXT_PADDING,
          iconTranslate: [0, translateY],
          iconTranslateAnchor: 'viewport',
          iconAllowOverlap: true,
          iconIgnorePlacement: true,
          iconEmissiveStrength: 1,
          textField: text,
          textFont: ['DIN Offc Pro Regular', 'Arial Unicode MS Regular'],
          textSize: TEXT_SIZE,
          textColor: theme.color.foreground.dynamic.primary,
          textAnchor: 'bottom',
          textTranslate: [0, translateY],
          textTranslateAnchor: 'viewport',
          textAllowOverlap: true,
          textIgnorePlacement: true,
        }}
      />
    </MapboxGL.ShapeSource>
  );
};
