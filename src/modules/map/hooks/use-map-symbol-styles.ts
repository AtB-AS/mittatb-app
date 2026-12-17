import {useThemeContext} from '@atb/theme';

import {
  nsrSymbolLayers,
  PinType,
  getIconZoomTransitionStyle,
} from '@atb-as/mapbox-shared';
import {
  Expression,
  SymbolLayerStyleProps,
  FilterExpression,
} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';
type ExpressionField = Expression[1];
import {SelectedMapItemProperties} from '../types';
import {PropulsionType} from '@atb/api/types/generated/mobility-types_v2';

// Symbols without a label appear at smallSymbolsStartScale (12px of 28px) and reach
// full size across scaleTransitionZoomRange, on an exponential curve: they stay small
// for a while, then grow quickly.
// Keep this a single segment (no stops in between). Mapbox evaluates zoom-based sizes
// per whole zoom level of tiles, and live vehicle tiles load after the zoom changes, so
// with more stops the icons jump in size when the next zoom level's tiles arrive.
export const scaleTransitionZoomRange = 2.4;
const scaleTransitionCurveBase = 16;
const smallSymbolsStartScale = 12 / 28;
const opacityTransitionExtraZoomRange = 0.05;
const smallestAllowedSizeFactor = 0.3;
const baseTextSizePx = 12.6;
// Text scale of station and cluster pins (the ones with a number). Their sprites in
// map-sprites are drawn at this scale, so the pins themselves keep icon size 1: Mapbox
// keeps the fixed parts of stretched sprites at full size, so iconSize can't shrink them.
const labelledPinTextScale = 0.72;
// Turns off the map's scaling of icons and text by the phone's text size
// (symbolScaleBehavior in use-map-view-config) for these layers. Mapbox doesn't scale
// the fixed parts of the stretched pins with a label, so they would distort. They keep
// their normal size instead. Needs the iconSizeScaleRange/textSizeScaleRange support
// added in the @rnmapbox/maps patch.
const noSymbolScaling = [1, 1];

type MapSymbolStylesProps = {
  selectedFeaturePropertyId: SelectedMapItemProperties['id'];
  pinType: PinType;
  reachFullScaleAtZoomLevel: number;
  textSizeFactor?: number;
  showBikeStationParkingInfo?: boolean;
};
// Returns Mapbox Style Expressions to determine map symbol styles.
export const useMapSymbolStyles = ({
  selectedFeaturePropertyId,
  pinType,
  reachFullScaleAtZoomLevel,
  textSizeFactor = 1.0,
  showBikeStationParkingInfo = false,
}: MapSymbolStylesProps) => {
  const {themeName} = useThemeContext();
  const isDarkMode = themeName === 'dark';

  // Swaps the bike icon + available-bikes count for a parking icon + free-slots count.
  const showParkingIconsForThisLayer =
    showBikeStationParkingInfo && pinType === 'station';
  const bikeStationIconVariant = showParkingIconsForThisLayer
    ? 'parking'
    : 'bikes';

  const featureId: Expression = ['get', 'id'];
  const selectedFeatureId = selectedFeaturePropertyId || ''; // because mapbox style expressions don't like undefined
  const nothingIsSelected: Expression = ['==', selectedFeatureId, ''];
  const isSelected: Expression = ['==', featureId, selectedFeatureId];
  const isMinimized: Expression = [
    'all',
    ['!', isSelected],
    ['!', nothingIsSelected],
  ];

  const countPropName = 'count';
  const count: Expression = ['get', countPropName];
  const numVehiclesAvailable: Expression = ['get', 'num_vehicles_available'];
  // Cannot be derived from capacity - num_vehicles_available: docks that are out of
  // service are neither occupied nor available. Absent when the operator doesn't report
  // it, and 0 then errs on the safe side rather than promising space that may not exist.
  const parkingSpacesAvailable: Expression = [
    'to-number',
    ['get', 'num_docks_available'],
    0,
  ];

  const isCluster: Expression = [
    'all',
    ['has', countPropName],
    ['!=', count, 1],
  ];

  const mapItemIconNonClusterState: Expression = [
    'case',
    isSelected,
    'selected',
    ['case', isMinimized, 'minimized', 'default'],
  ];
  const mapItemIconState: Expression = [
    'case',
    isCluster,
    ['case', isMinimized, 'cluster_minimized', 'cluster'],
    mapItemIconNonClusterState,
  ];

  const iconFullSize = 1;

  const {iconOpacity} = getIconZoomTransitionStyle(
    reachFullScaleAtZoomLevel,
    iconFullSize,
    scaleTransitionZoomRange,
    opacityTransitionExtraZoomRange,
  );

  const stopPlacesExpression: (Expression | ExpressionField)[] = nsrSymbolLayers
    .filter(
      (nsrSymbolLayer) =>
        nsrSymbolLayer.filter !== undefined &&
        nsrSymbolLayer.iconCode !== undefined,
    )
    .flatMap((nsrSymbolLayer) => [
      nsrSymbolLayer.filter,
      nsrSymbolLayer.iconCode as ExpressionField,
    ]);

  const vehicle_type_form_factor: Expression = [
    'get',
    'vehicle_type_form_factor',
  ];
  const vehicle_type_propulsion_type: Expression = [
    'get',
    'vehicle_type_propulsion_type',
  ];
  const isElectric: Expression = [
    'in',
    vehicle_type_propulsion_type,
    ['literal', [PropulsionType.Electric, PropulsionType.ElectricAssist]],
  ];

  const iconCode: Expression = [
    'case',
    ...stopPlacesExpression,
    ['==', vehicle_type_form_factor, 'SCOOTER'],
    'scooter',
    ['==', vehicle_type_form_factor, 'SCOOTER_STANDING'],
    'scooter',
    ['==', vehicle_type_form_factor, 'BICYCLE'],
    // Station pins never distinguish propulsion: e-bikes and regular bikes share the same
    // stations, and only `stationpin_citybike_*` sprites exist (no `stationpin_ebike_*`).
    // Vehicle pins do distinguish, and have `vehiclepin_ebike_*` sprites for it.
    pinType === 'station'
      ? 'citybike'
      : ['case', isElectric, 'ebike', 'citybike'],
    ['==', vehicle_type_form_factor, 'CAR'],
    'sharedcar',
    'non-existing-icon',
  ];

  const systemId: Expression = ['get', 'system_id'];
  const transportOperator: Expression = [
    'case',
    ['!', ['has', 'system_id']],
    'generic',
    [
      'case',
      ['==', ['slice', systemId, 0, 4], 'ryde'],
      'ryde',
      ['==', ['slice', systemId, 0, 3], 'voi'],
      'voi',
      ['==', ['slice', systemId, 0, 4], 'dott'],
      'dott',
      ['==', ['slice', systemId, 0, 4], 'hyre'],
      'hyre',
      ['==', ['slice', systemId, 0, 9], 'getaround'],
      'getaround',
      'generic',
    ],
  ];

  const suffix: Expression =
    pinType === 'vehicle'
      ? [
          'case',
          [
            'any',
            ['==', iconCode, 'scooter'],
            ['==', iconCode, 'sharedcar'],
            ['all', ['==', iconCode, 'ebike'], ['!', isCluster]],
          ],
          transportOperator,
          '',
        ]
      : [
          'concat',
          mapItemIconNonClusterState,
          [
            'case',
            ['==', iconCode, 'sharedcar'],
            ['concat', '_', transportOperator],
            '',
          ],
        ];

  // should make this easier to understand, perhaps rename images to achieve it
  const iconImage: Expression = [
    'concat',
    pinType,
    'pin_',
    iconCode,
    pinType === 'stop' ? '' : '_',
    pinType === 'stop'
      ? ''
      : pinType !== 'station'
        ? mapItemIconState
        : [
            'case',
            ['==', iconCode, 'citybike'],
            bikeStationIconVariant,
            // Station iconCode can't currently be 'ebike' (see the pinType check where
            // iconCode is built), but kept so the variant stays right if that changes.
            ['==', iconCode, 'ebike'],
            bikeStationIconVariant,
            ['==', iconCode, 'sharedcar'],
            'cars',
            'bikes',
          ],
    ['case', ['==', suffix, ''], '', '_'],
    suffix,
    '_',
    themeName,
  ];

  const textSizePx = baseTextSizePx * textSizeFactor;

  const numberOfUnits: Expression =
    pinType == 'vehicle'
      ? count
      : showParkingIconsForThisLayer
        ? parkingSpacesAvailable
        : numVehiclesAvailable;
  const numberOfUnitsLimitedAt99Plus: Expression = [
    'case',
    isMinimized,
    '+',
    ['>', numberOfUnits, 99],
    '99+',
    // `to-string` is required: textField only accepts formatted/string/value, so a
    // number-typed expression (e.g. the parking-spaces arithmetic) is rejected outright,
    // which fails the whole layer insert. `numberOfUnits` stays numeric everywhere else.
    ['to-string', numberOfUnits],
  ];

  const symbolSortKey: Expression = [
    '+',
    [
      'case',
      ['==', iconCode, 'ebike'],
      2000, // Bikes get priority
      ['==', iconCode, 'scooter'],
      1000, // Scooters stay below
      0, // Default
    ],
    ['case', isCluster, 3000, 0], // Clusters get priority

    // Also give priority to clusters/stations with higher count.
    // Location data is not accessible in style expressions, so uniqueness requires an id. Using numberOfUnits resolves this for all cases apart from when numberOfUnits is the same.
    ['coalesce', numberOfUnits, 0],
  ];

  const textField: Expression =
    pinType == 'station'
      ? [
          'case',
          ['!=', mapItemIconNonClusterState, 'minimized'],
          numberOfUnitsLimitedAt99Plus,
          '',
        ]
      : ['case', isCluster, numberOfUnitsLimitedAt99Plus, ''];

  // Pins with a label are fitted around it (iconTextFit), so their sprites must have a
  // content box (`content` in the sprite index). They always have the same size and only
  // fade in: Mapbox can't scale a stretchable sprite
  const hasLabel: Expression = ['!=', textField, ''];
  // The selected pin (SelectedFeatureIcon) sets its own size and places its number by
  // the unscaled text size, so its sprite and text keep full size.
  const isScaledLabelledPin: Expression = ['all', hasLabel, ['!', isSelected]];
  const labelledTextScale: Expression = [
    'case',
    isScaledLabelledPin,
    labelledPinTextScale,
    1,
  ];
  const startOfScaleTransition =
    reachFullScaleAtZoomLevel - scaleTransitionZoomRange;
  const iconSize: Expression = [
    'interpolate',
    ['exponential', scaleTransitionCurveBase],
    ['zoom'],
    startOfScaleTransition,
    ['case', hasLabel, iconFullSize, smallSymbolsStartScale],
    reachFullScaleAtZoomLevel,
    iconFullSize,
  ];

  const iconStyle: SymbolLayerStyleProps = {
    iconImage,
    iconTextFit: 'both',
    iconOffset: [0, 0],
    iconAllowOverlap: true,
    iconOpacity,
    iconSize,
    iconSizeScaleRange: noSymbolScaling,
    symbolSortKey,
    iconEmissiveStrength: 1,
  };

  const textSize: Expression = [
    'interpolate',
    ['linear'],
    ['zoom'],
    startOfScaleTransition,
    [
      'case',
      hasLabel,
      ['*', labelledTextScale, textSizePx],
      smallestAllowedSizeFactor * textSizePx,
    ],
    reachFullScaleAtZoomLevel,
    ['*', labelledTextScale, textSizePx],
  ];

  const textStyle: SymbolLayerStyleProps = {
    textField,
    textOpacity: iconOpacity, // Text opacity should follow same rules as icon opacity
    textColor: isDarkMode ? '#ffffff' : '#000000',
    textSize,
    textSizeScaleRange: noSymbolScaling,
    textFont: ['Open Sans Bold'],
    textAnchor: 'left',
    textAllowOverlap: true,
  };
  return {
    isSelected,
    iconStyle,
    textStyle,
  };
};

/**
 * Add this filter to hide far away items.
 * The higher pitch, the less distance away makes sense to show.
 * Otherwise the whole horizon may be filled with items.
 */
export const hideItemsInTheDistanceFilter: FilterExpression = [
  'case',
  ['<=', ['pitch'], 40],
  true,
  [
    '<=',
    ['distance-from-center'],
    [
      'min',
      ['interpolate', ['linear'], ['pitch'], 50, 1, 85, 0.75],
      ['interpolate', ['linear'], ['zoom'], 10, 1, 18, 0.75],
    ],
  ],
];
