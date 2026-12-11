import React, {useMemo} from 'react';
import MapboxGL from '@rnmapbox/maps';
import {hitboxCoveringIconOnly, useMapSymbolStyles} from '@atb/modules/map';
import {SelectedFeatureIdProp} from '../../types';
import {OnPressEvent} from 'node_modules/@rnmapbox/maps/src/types/OnPressEvent';

import {
  TileLayerName,
  useTileUrlTemplate,
} from '../../hooks/use-tile-url-template';
import {
  MapSlotLayerId,
  StyleJsonVectorSource,
} from '../../hooks/use-mapbox-json-style';
import {
  Expression,
  FilterExpression,
} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';

import {hideItemsInTheDistanceFilter} from '../../hooks/use-map-symbol-styles';

const vehiclesAndStationsVectorSourceId =
  'vehicles-clustered-and-stations-source';

// Vehicles and stations appear at this zoom level (also the tile source's minzoom).
const VEHICLES_AND_STATIONS_MIN_ZOOM = 14;
// They show minimized until this zoom level, and as full icons from it.
const SWITCH_TO_FULL_ICON_AT_ZOOM = 16;
// Minimized icons grow from this share of the minimized sprite's size.
const MINIMIZED_START_SCALE = 0.5;
// Full icons grow from this share of their full size, over this many zoom levels.
const FULL_ICON_START_SCALE = 20 / 28;
const FULL_ICON_GROW_ZOOM_RANGE = 0.4;

/**
 * Minimized and full icons are separate layers that hand over at
 * SWITCH_TO_FULL_ICON_AT_ZOOM (Mapbox hides a layer from its maxZoomLevel).
 * One layer can't do both: the size has to drop where the image changes, and Mapbox
 * interpolates iconSize between the stops around each tile's zoom level, so icons
 * would shrink while zooming in. The hidden layer only loads tiles for the preloader.
 */
type SymbolLayerVariant = 'minimized' | 'full' | 'hidden';

const symbolLayerVariants: Record<
  SymbolLayerVariant,
  {
    idSuffix: string;
    minZoomLevel: number;
    maxZoomLevel?: number;
    symbolStyles: Omit<
      Parameters<typeof useMapSymbolStyles>[0],
      'selectedFeaturePropertyId' | 'pinType'
    >;
  }
> = {
  minimized: {
    idSuffix: 'visible-minimized',
    minZoomLevel: VEHICLES_AND_STATIONS_MIN_ZOOM,
    maxZoomLevel: SWITCH_TO_FULL_ICON_AT_ZOOM,
    symbolStyles: {
      minimized: true,
      reachFullScaleAtZoomLevel: SWITCH_TO_FULL_ICON_AT_ZOOM,
      startScale: MINIMIZED_START_SCALE,
      zoomRange: SWITCH_TO_FULL_ICON_AT_ZOOM - VEHICLES_AND_STATIONS_MIN_ZOOM,
    },
  },
  full: {
    idSuffix: 'visible',
    minZoomLevel: SWITCH_TO_FULL_ICON_AT_ZOOM,
    symbolStyles: {
      reachFullScaleAtZoomLevel:
        SWITCH_TO_FULL_ICON_AT_ZOOM + FULL_ICON_GROW_ZOOM_RANGE,
      startScale: FULL_ICON_START_SCALE,
      zoomRange: FULL_ICON_GROW_ZOOM_RANGE,
      // The minimized layer was visible right before, so no fade-in.
      fadeIn: false,
    },
  },
  hidden: {
    idSuffix: 'hidden',
    minZoomLevel: VEHICLES_AND_STATIONS_MIN_ZOOM,
    // Rendered with an empty style, so the symbol styles are unused.
    symbolStyles: {reachFullScaleAtZoomLevel: VEHICLES_AND_STATIONS_MIN_ZOOM},
  },
};

type VehiclesProps = SelectedFeatureIdProp & {
  showVehicles: boolean;
  showCarVehicles: boolean;
};

export const VehiclesWithClusters = ({
  hideSymbols = false,
  ...props
}: VehiclesProps & {
  hideSymbols?: boolean;
}) =>
  hideSymbols ? (
    <VehiclesSymbolLayer {...props} variant="hidden" />
  ) : (
    <>
      <VehiclesSymbolLayer {...props} variant="minimized" />
      <VehiclesSymbolLayer {...props} variant="full" />
    </>
  );

const VehiclesSymbolLayer = ({
  selectedFeatureId,
  showVehicles,
  showCarVehicles,
  variant,
}: VehiclesProps & {variant: SymbolLayerVariant}) => {
  const hideSymbols = variant === 'hidden';
  const {idSuffix, minZoomLevel, maxZoomLevel, symbolStyles} =
    symbolLayerVariants[variant];
  const {isSelected, iconStyle, textStyle} = useMapSymbolStyles({
    selectedFeaturePropertyId: selectedFeatureId,
    pinType: 'vehicle',
    ...symbolStyles,
  });

  const filter: {filter: FilterExpression} | undefined = useMemo(() => {
    // The tile layer carries cars, but they are toggled by their own map filter,
    // separate from the one covering scooters and free floating bikes.
    const isCar: Expression = [
      '==',
      ['get', 'vehicle_type_form_factor'],
      'CAR',
    ];
    return hideSymbols
      ? undefined
      : {
          filter: [
            'all',
            ['!', isSelected],
            [
              'any',
              ['all', isCar, showCarVehicles],
              ['all', ['!', isCar], showVehicles],
            ],
            hideItemsInTheDistanceFilter,
          ],
        };
  }, [isSelected, hideSymbols, showVehicles, showCarVehicles]);

  const style = useMemo(
    () => ({
      ...iconStyle,
      ...textStyle,
    }),
    [iconStyle, textStyle],
  );

  return (
    <MapboxGL.SymbolLayer
      id={`vehicles-clustered-symbol-layer-${idSuffix}`}
      sourceID={vehiclesAndStationsVectorSourceId}
      sourceLayerID="combined_layer"
      minZoomLevel={minZoomLevel}
      maxZoomLevel={maxZoomLevel}
      aboveLayerID={MapSlotLayerId.Vehicles}
      style={hideSymbols ? {} : style}
      {...filter}
    />
  );
};

type StationsProps = SelectedFeatureIdProp & {
  showNonVirtualStations: boolean;
  showCityBikeStations: boolean;
  showSharedCarStations: boolean;
  showBikeStationParkingInfo?: boolean;
};

export const StationsWithClusters = ({
  hideSymbols = false,
  ...props
}: StationsProps & {
  hideSymbols?: boolean;
}) =>
  hideSymbols ? (
    <StationsSymbolLayer {...props} variant="hidden" />
  ) : (
    <>
      <StationsSymbolLayer {...props} variant="minimized" />
      <StationsSymbolLayer {...props} variant="full" />
    </>
  );

const StationsSymbolLayer = ({
  selectedFeatureId,
  showNonVirtualStations,
  showCityBikeStations,
  showSharedCarStations,
  showBikeStationParkingInfo = false,
  variant,
}: StationsProps & {variant: SymbolLayerVariant}) => {
  const hideSymbols = variant === 'hidden';
  const showVirtualStations = false; // not supported yet. Also – consider using a virtualStationsFilter prop instead
  const {idSuffix, minZoomLevel, maxZoomLevel, symbolStyles} =
    symbolLayerVariants[variant];
  const {isSelected, iconStyle, textStyle} = useMapSymbolStyles({
    // During an active trip the selected feature id is the *rented vehicle's* id, which no
    // station matches - that minimizes every station and blanks out its label. No station is
    // selected in that state anyway, so deliberately pass none while showing parking info.
    selectedFeaturePropertyId: showBikeStationParkingInfo
      ? undefined
      : selectedFeatureId,
    pinType: 'station',
    showBikeStationParkingInfo,
    ...symbolStyles,
  });

  const filter: {filter: FilterExpression} | undefined = useMemo(() => {
    const isVirtualStation: Expression = ['get', 'is_virtual_station'];
    const vehicle_type_form_factor: Expression = [
      'get',
      'vehicle_type_form_factor',
    ];
    return hideSymbols
      ? undefined
      : {
          filter: [
            'all',
            ['!', isSelected],
            [
              'any',
              ['==', isVirtualStation, showVirtualStations],
              ['!=', isVirtualStation, showNonVirtualStations],
            ],
            [
              'any',
              [
                'all',
                ['==', vehicle_type_form_factor, 'BICYCLE'],
                ['!', !showCityBikeStations],
              ],
              [
                'all',
                ['==', vehicle_type_form_factor, 'CAR'],
                ['!', !showSharedCarStations],
              ],
            ],
            hideItemsInTheDistanceFilter,
          ],
        };
  }, [
    isSelected,
    showVirtualStations,
    showNonVirtualStations,
    showCityBikeStations,
    showSharedCarStations,
    hideSymbols,
  ]);

  const style = useMemo(
    () => ({
      ...iconStyle,
      ...textStyle,
      iconAllowOverlap: true,
    }),
    [iconStyle, textStyle],
  );

  // Stations normally render below NSR items, so a nearby stop place can cover a
  // station icon and its label. While showing parking info the free-slots count is
  // what the user is navigating by, so stations are lifted above the stop places.
  const slotLayerId = showBikeStationParkingInfo
    ? MapSlotLayerId.StationsAboveNsrItems
    : MapSlotLayerId.Stations;

  return (
    <MapboxGL.SymbolLayer
      id={`stations-clustered-symbol-layer-${idSuffix}`}
      sourceID={vehiclesAndStationsVectorSourceId}
      sourceLayerID="combined_stations_layer"
      minZoomLevel={minZoomLevel}
      maxZoomLevel={maxZoomLevel}
      aboveLayerID={slotLayerId}
      style={hideSymbols ? {} : style}
      {...filter}
    />
  );
};

// Vehicles and stations are grouped to optimize tile loading (limiting the number of requests)
export const VehiclesAndStations = ({
  selectedFeatureId,
  onPress,
  showVehicles,
  showCarVehicles,
  showCityBikeStations,
  showSharedCarStations,
  showBikeStationParkingInfo = false,
}: SelectedFeatureIdProp & {
  onPress?: (e: OnPressEvent) => void;
  showVehicles: boolean;
  showCarVehicles: boolean;
  showCityBikeStations: boolean;
  showSharedCarStations: boolean;
  showBikeStationParkingInfo?: boolean;
}) => {
  const showStations = showCityBikeStations || showSharedCarStations;
  const showAnyVehicles = showVehicles || showCarVehicles;
  if (!showAnyVehicles && !showStations) return null;

  return (
    <MapboxGL.VectorSource
      id={vehiclesAndStationsVectorSourceId}
      existing={true}
      hitbox={hitboxCoveringIconOnly}
      onPress={onPress}
    >
      <>
        {!!showAnyVehicles && (
          <VehiclesWithClusters
            selectedFeatureId={selectedFeatureId}
            showVehicles={showVehicles}
            showCarVehicles={showCarVehicles}
          />
        )}
        {!!showStations && (
          <StationsWithClusters
            selectedFeatureId={selectedFeatureId}
            showNonVirtualStations={true}
            showCityBikeStations={showCityBikeStations}
            showSharedCarStations={showSharedCarStations}
            showBikeStationParkingInfo={showBikeStationParkingInfo}
          />
        )}
      </>
    </MapboxGL.VectorSource>
  );
};

/**
 * In order to only store live data in memory, not in the locally stored cache,
 * volatile should be set to true. However, since rnmapbox doesn't yet support
 * this prop on MapboxGL.VectorSource (see https://github.com/rnmapbox/maps/discussions/3351),
 * the source must instead be sent directly as styleJson. MapboxGL.VectorSource can
 * then access this source with existing=true and the same source id.
 * @returns {id: string, source: StyleJsonVectorSource}
 */
export const useVehiclesAndStationsVectorSource: () => {
  id: string;
  source: StyleJsonVectorSource;
} = () => {
  // Could consider adding the sources only if shown.
  // The reason not to, is to simplify potential cache tile hotloading on the server.
  const tileLayerNames: TileLayerName[] = [
    'vehicles_clustered_v3',
    'stations_clustered_v2',
  ];
  const tileUrlTemplate = useTileUrlTemplate(tileLayerNames);

  return useMemo(
    () => ({
      id: vehiclesAndStationsVectorSourceId,
      source: {
        type: 'vector',
        tiles: [tileUrlTemplate || ''],
        minzoom: VEHICLES_AND_STATIONS_MIN_ZOOM,
        maxzoom: 17,
        volatile: true,
      },
    }),
    [tileUrlTemplate],
  );
};
