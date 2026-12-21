import React, {useMemo} from 'react';
import MapboxGL from '@rnmapbox/maps';
import {Feature, GeoJsonProperties, Point} from 'geojson';
import {hitboxCoveringIconOnly, useMapSymbolStyles} from '@atb/modules/map';
import {Expression} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';
import {PinType} from '@atb-as/mapbox-shared';
import {MapSlotLayerId} from '../hooks/use-mapbox-json-style';
import {
  StationFeaturePropertiesSchema,
  VehicleFeaturePropertiesSchema,
} from '@atb/api/types/mobility';

const followFontScale = [0.8, 2];

export const SelectedFeatureIcon = ({
  selectedFeature,
}: {
  selectedFeature?: Feature<Point, GeoJsonProperties>;
}) => {
  const selectedFeatureWithId = useMemo(
    () =>
      !!selectedFeature
        ? {...selectedFeature, id: selectedFeature?.properties?.id} // fixes a bug (crash) on Android for when selectedFeature.id is undefined
        : undefined,
    [selectedFeature],
  );

  const pinType = getPinType(selectedFeatureWithId?.properties);

  const textSizeFactor = 1.61; // increased text size since the icon is larger
  const {iconStyle, textStyle} = useMapSymbolStyles({
    selectedFeaturePropertyId: selectedFeatureWithId?.properties?.id,
    pinType: pinType,
    reachFullScaleAtZoomLevel: 0,
    textSizeFactor,
  });
  const {iconImage, iconSizeScaleRange} = iconStyle;
  if (!selectedFeatureWithId) {
    return null;
  }

  const numVehiclesAvailable: Expression = ['get', 'num_vehicles_available'];

  const textField: Expression = [
    'to-string',
    pinType == 'station' ? numVehiclesAvailable : '',
  ];

  // The pin is fitted around the label, so the label places it, not iconAnchor. The
  // content box is centred 35px above the bottom of the 65px sprite.
  const textSizePx = 12.6 * textSizeFactor;
  const textOffset: [number, number] = [0, -35 / textSizePx];

  const customTextStyle = {
    ...textStyle,
    textField,
    textOffset,
  };

  return (
    <MapboxGL.ShapeSource
      id="selected-vehicle-source"
      shape={selectedFeatureWithId}
      hitbox={hitboxCoveringIconOnly}
    >
      <MapboxGL.SymbolLayer
        id="selected-vehicle-symbol-layer"
        aboveLayerID={MapSlotLayerId.SelectedFeature}
        style={{
          ...customTextStyle,
          iconImage,
          iconAnchor: 'bottom',
          // Compensation for the shadow: the tip of the pin is 8px above the bottom of the sprite.
          iconTranslate: [0, 8],
          iconTranslateAnchor: 'viewport',
          textTranslate: [0, 8],
          textTranslateAnchor: 'viewport',
          iconTextFit: 'both',
          iconSize: 1,
          iconSizeScaleRange:
            pinType === 'stop' ? followFontScale : iconSizeScaleRange,
          iconAllowOverlap: true,
        }}
      />
    </MapboxGL.ShapeSource>
  );
};

function getPinType(selectedFeatureProperties?: GeoJsonProperties): PinType {
  switch (selectedFeatureProperties?.entityType) {
    case 'StopPlace':
    case 'Parking':
    case 'Quay':
      return 'stop';
    default:
      if (
        StationFeaturePropertiesSchema.safeParse(selectedFeatureProperties)
          .success
      ) {
        return 'station';
      }
      if (
        VehicleFeaturePropertiesSchema.safeParse(selectedFeatureProperties)
          .success
      ) {
        return 'vehicle';
      }
      return 'unknown';
  }
}
