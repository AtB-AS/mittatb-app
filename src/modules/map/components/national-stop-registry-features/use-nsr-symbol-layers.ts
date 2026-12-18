import {useThemeContext} from '@atb/theme';
import {
  getFilterWhichAlsoHidesSelectedFeature,
  getLayerPropsDeterminedByZoomLevel,
  getNsrLayerSourceProps,
  LayerPropsDeterminedByZoomLevelParams,
  nsrSymbolLayers,
  NsrSymbolLayerTextLocation,
} from '@atb-as/mapbox-shared';
import {NsrProps} from './NationalStopRegistryFeatures';
import {
  Expression,
  SymbolLayerStyleProps,
} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';
import {Props as SymbolLayerProps} from 'node_modules/@rnmapbox/maps/src/components/SymbolLayer';
import {useMemo} from 'react';
import {hideItemsInTheDistanceFilter} from '../../hooks/use-map-symbol-styles';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {getFilterWhichOnlyShowsVisibleIds} from './get-filter-which-only-shows-visible-ids';

// Visible stop pin size in px per zoom level. The pin is 28px at icon size 1.
// Stops appear at 12px, grow to 14px, are 20px when mobility appears (zoom 14), and
// reach full size together with the mobility symbols.
// Keep these on whole zoom levels (only the last may be in between): Mapbox evaluates
// zoom-based sizes per whole zoom level of tiles, and skips stops in between.
const STOP_PIN_FULL_SIZE_PX = 28;
const STOP_PIN_SIZE_PX_BY_ZOOM: [zoom: number, sizePx: number][] = [
  [11, 12],
  [12, 14],
  [13, 14],
  [14, 20],
  [16, 20],
  [16.4, 28],
];
const getStopPinIconSize = (appearAtZoomLevel: number): Expression => [
  'interpolate',
  ['linear'],
  ['zoom'],
  ...[[appearAtZoomLevel, 12] as const, ...STOP_PIN_SIZE_PX_BY_ZOOM]
    .filter(([zoom], i) => i === 0 || zoom > appearAtZoomLevel)
    .flatMap(([zoom, sizePx]) => [zoom, sizePx / STOP_PIN_FULL_SIZE_PX]),
];

export const useNsrSymbolLayers = (
  selectedFeaturePropertyId: NsrProps['selectedFeaturePropertyId'],
  visibleIds: NsrProps['visibleIds'],
): SymbolLayerProps[] => {
  const {theme, themeName} = useThemeContext();
  const {mapbox_nsr_source_layer_id} = useRemoteConfigContext();

  return useMemo(
    () =>
      nsrSymbolLayers.map((nsrSymbolLayer) => {
        const {
          id,
          iconCode,
          textLocation,
          textField,
          reachFullScaleAtZoomLevel,
        } = nsrSymbolLayer;
        const nsrSymbolLayerSourceProps = getNsrLayerSourceProps(
          mapbox_nsr_source_layer_id,
          id,
        );

        const filter = getFilterWhichOnlyShowsVisibleIds(
          getFilterWhichAlsoHidesSelectedFeature(
            [...nsrSymbolLayer.filter, hideItemsInTheDistanceFilter],
            selectedFeaturePropertyId,
          ),
          visibleIds,
        );

        // inital values are set for the case when textLocation === NsrSymbolLayerTextLocation.InsideCircle
        let textColor: SymbolLayerStyleProps['textColor'] =
          theme.color.transport.city.foreground.primary;
        let textHaloColor: SymbolLayerStyleProps['textHaloColor'] =
          theme.color.transport.city.foreground.secondary;
        let textHaloWidth: SymbolLayerStyleProps['textHaloWidth'] = 0.3;
        let textVariableAnchor: SymbolLayerStyleProps['textVariableAnchor'] = [
          'center',
        ];

        let layerPropsDeterminedByZoomLevelParams: LayerPropsDeterminedByZoomLevelParams =
          {
            reachFullScaleAtZoomLevel,
            selectedFeaturePropertyId,
            opacityTransitionZoomRangeDelay: 0,
            showTextWhileAFeatureIsSelected: true,
            textSizeFactor: 0.65,
          };

        if (textLocation === NsrSymbolLayerTextLocation.BelowIcon) {
          textColor = theme.color.foreground.dynamic.primary;
          textHaloColor = theme.color.foreground.inverse.primary;

          textHaloWidth = 2;
          textVariableAnchor = ['top'];

          layerPropsDeterminedByZoomLevelParams = {
            reachFullScaleAtZoomLevel,
            selectedFeaturePropertyId,
            iconImageProps: {
              iconCode,
              themeName,
            },
          };
        }

        const {minZoomLevel, style} = getLayerPropsDeterminedByZoomLevel(
          layerPropsDeterminedByZoomLevelParams,
        );
        const {iconImage, iconOpacity, textSize, textOpacity} = style;

        const iconStyleProps: SymbolLayerStyleProps = !nsrSymbolLayer?.iconCode
          ? {}
          : {
              iconImage,
              iconSize: getStopPinIconSize(minZoomLevel),
              iconOpacity,
              iconIgnorePlacement: true,
              iconAllowOverlap: true,
              iconPadding: 0,
              iconOffset: [0, 0],
            };

        const textStyleProps: SymbolLayerStyleProps = !nsrSymbolLayer?.textField
          ? {}
          : {
              textSize,
              textOpacity,
              textField,
              textColor,
              textHaloColor,
              textVariableAnchor,
              textAnchor: 'top',
              textFont: ['DIN Offc Pro Regular', 'Arial Unicode MS Regular'],
              textRadialOffset: 1.2,
              textAllowOverlap: true,
              textMaxWidth: 7,
              textLineHeight: 0.9,
              textIgnorePlacement: true,
              textTranslate: [0, 0],
              textHaloWidth,
            };

        return {
          ...nsrSymbolLayerSourceProps,
          id,
          filter,
          minZoomLevel,
          style: {
            ...iconStyleProps,
            ...textStyleProps,
          },
        };
      }),
    [
      mapbox_nsr_source_layer_id,
      selectedFeaturePropertyId,
      theme.color.foreground.dynamic.primary,
      theme.color.foreground.inverse.primary,
      theme.color.transport.city.foreground.primary,
      theme.color.transport.city.foreground.secondary,
      themeName,
      visibleIds,
    ],
  );
};
