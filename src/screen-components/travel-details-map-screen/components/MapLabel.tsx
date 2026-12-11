import React from 'react';
import MapboxGL from '@rnmapbox/maps';
import {Point} from 'geojson';
import {useThemeContext} from '@atb/theme';
import {ROUTE_DOT_RADIUS} from './MapRoute';

const TEXT_SIZE = 16;
// top, right, bottom, left
const TEXT_PADDING = [3, 5, 3, 5];
// Distance from the bottom of the content area to the arrow tip in the
// `textpin_*` sprite.
const ARROW_HEIGHT = 8;
const GAP_ABOVE_DOT = 1;

// With `iconTextFit` the pin is fitted around the text, so the text is
// offset to place the arrow tip on the line, or right above the dot.
const TEXT_OFFSET_Y_LINE = -(TEXT_PADDING[2] + ARROW_HEIGHT) / TEXT_SIZE;
const TEXT_OFFSET_Y_DOT =
  TEXT_OFFSET_Y_LINE - (ROUTE_DOT_RADIUS + GAP_ABOVE_DOT) / TEXT_SIZE;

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
  const shape: GeoJSON.Feature = {
    type: 'Feature',
    geometry: point,
    properties: {},
  };
  return (
    <>
      <MapboxGL.ShapeSource id={id + '-shape'} shape={shape}>
        <MapboxGL.SymbolLayer
          id={id + '-label'}
          style={{
            iconImage: 'textpin_' + themeName,
            iconTextFit: 'both',
            iconTextFitPadding: TEXT_PADDING,
            iconAllowOverlap: true,
            iconIgnorePlacement: true,
            iconEmissiveStrength: 1,
            textField: text,
            textFont: ['DIN Offc Pro Regular', 'Arial Unicode MS Regular'],
            textSize: TEXT_SIZE,
            textColor: theme.color.foreground.dynamic.primary,
            textAnchor: 'bottom',
            textOffset: [
              0,
              pointsAt === 'line' ? TEXT_OFFSET_Y_LINE : TEXT_OFFSET_Y_DOT,
            ],
            textAllowOverlap: true,
            textIgnorePlacement: true,
          }}
        />
      </MapboxGL.ShapeSource>
    </>
  );
};
