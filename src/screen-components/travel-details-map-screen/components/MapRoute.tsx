import {useTransportColor} from '@atb/utils/use-transport-color';
import MapboxGL from '@rnmapbox/maps';
import {Point} from 'geojson';
import hexToRgba from 'hex-to-rgba';
import React from 'react';
import {View} from 'react-native';
import {getFirstAndLastPosition, MapLine, pointOf} from '../utils';

export const ROUTE_DOT_RADIUS = 7.5;

export const MapRoute: React.FC<{lines: MapLine[]}> = ({lines}) => {
  return (
    <>
      {lines.map((line, index) => (
        <MapLineItem key={'line-' + index} line={line} index={index} />
      ))}
    </>
  );
};

function getFirstAndLastPoint(line: MapLine): [Point, Point] {
  const [first, last] = getFirstAndLastPosition(line);
  return [pointOf(first), pointOf(last)];
}

type MapLineItemProps = {
  line: MapLine;
  index: number;
};
function MapLineItem({line, index}: MapLineItemProps) {
  const lineColorInput = useTransportColor(
    line?.faded ? undefined : line?.travelType,
    line?.subMode,
    line.isFlexible,
  ).background;

  const lineColor = line?.faded
    ? hexToRgba(lineColorInput, 0.5)
    : lineColorInput;

  const dottedLineStyle = {
    lineCap: 'round',
    lineDasharray: [0, 2],
  };
  const customStyle = line.travelType === 'foot' ? dottedLineStyle : {};

  return (
    <View>
      <MapboxGL.ShapeSource id={'shape-' + index} shape={line.geometry}>
        <MapboxGL.LineLayer
          id={'line-' + index}
          style={{
            lineWidth: 4,
            lineOffset: -1,
            lineColor,
            lineEmissiveStrength: 1,
            ...customStyle,
          }}
        />
      </MapboxGL.ShapeSource>

      <MapboxGL.ShapeSource
        id={'switch-' + index}
        shape={{
          type: 'GeometryCollection',
          geometries: getFirstAndLastPoint(line),
        }}
      >
        <MapboxGL.CircleLayer
          id={'line-symbol-' + index}
          style={{
            circleRadius: ROUTE_DOT_RADIUS,
            circleColor: lineColor,
            circleEmissiveStrength: 1,
          }}
        />
      </MapboxGL.ShapeSource>
    </View>
  );
}
