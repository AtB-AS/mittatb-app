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
import {SymbolLayerStyleProps} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';
import {Props as SymbolLayerProps} from 'node_modules/@rnmapbox/maps/src/components/SymbolLayer';
import {useMemo} from 'react';
import {hideItemsInTheDistanceFilter} from '../../hooks/use-map-symbol-styles';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {getFilterWhichOnlyShowsVisibleIds} from './get-filter-which-only-shows-visible-ids';

// Stop places show minimized (a 14px square at scale 1) until this zoom level, and
// as full pins from it.
const STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM = 14;
// The minimized square grows between these scales, from where the stop place appears.
const STOP_PIN_MINIMIZED_START_SCALE = 0.5;
const STOP_PIN_MINIMIZED_END_SCALE = 1;
// The full pin grows from STOP_PIN_START_SIZE_PX to full size by this zoom level.
// The visible pin is 28px at scale 1 (the 44px sprite includes shadow padding).
const STOP_PIN_FULL_SIZE_AT_ZOOM = 14.4;
const STOP_PIN_START_SIZE_PX = 20;
const STOP_PIN_FULL_SIZE_PX = 28;

export const useNsrSymbolLayers = (
  selectedFeaturePropertyId: NsrProps['selectedFeaturePropertyId'],
  visibleIds: NsrProps['visibleIds'],
): SymbolLayerProps[] => {
  const {theme, themeName} = useThemeContext();
  const {mapbox_nsr_source_layer_id} = useRemoteConfigContext();

  return useMemo(
    () =>
      nsrSymbolLayers.flatMap((nsrSymbolLayer): SymbolLayerProps[] => {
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
        const {iconOpacity, textSize, textOpacity} = style;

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

        const layerBaseProps = {...nsrSymbolLayerSourceProps, filter};

        if (!iconCode) {
          return [{...layerBaseProps, id, minZoomLevel, style: textStyleProps}];
        }

        const iconBaseStyleProps: SymbolLayerStyleProps = {
          iconOpacity,
          iconIgnorePlacement: true,
          iconAllowOverlap: true,
          iconPadding: 0,
          iconOffset: [0, 0],
        };

        // Replaces the shared iconImage and iconSize with a minimized layer and a full
        // pin layer that hand over at STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM (Mapbox hides a
        // layer from its maxZoomLevel). One layer can't do both: the size has to drop
        // where the image changes, and Mapbox interpolates iconSize between the stops
        // around each tile's zoom level, so the squares would shrink while zooming in.
        const aFeatureIsSelected = !!selectedFeaturePropertyId;
        const minimizedPinImage = `stoppin_${iconCode}_minimized_${themeName}`;
        // While a feature is selected, stop places stay minimized, as before.
        const fullPinImage = aFeatureIsSelected
          ? minimizedPinImage
          : `stoppin_${iconCode}_default_${themeName}`;

        const fullPinLayer: SymbolLayerProps = {
          ...layerBaseProps,
          id,
          minZoomLevel: STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM,
          style: {
            ...iconBaseStyleProps,
            iconImage: fullPinImage,
            iconSize: [
              'interpolate',
              ['linear'],
              ['zoom'],
              STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM,
              STOP_PIN_START_SIZE_PX / STOP_PIN_FULL_SIZE_PX,
              STOP_PIN_FULL_SIZE_AT_ZOOM,
              1,
            ],
            ...textStyleProps,
          },
        };

        const minimizedPinLayer: SymbolLayerProps = {
          ...layerBaseProps,
          id: `${id}_minimized`,
          // Assumes every stop type with an icon appears before the switch zoom level
          // (they appear at 11.5 or earlier), so the iconSize stops below ascend.
          minZoomLevel,
          maxZoomLevel: STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM,
          style: {
            ...iconBaseStyleProps,
            iconImage: minimizedPinImage,
            iconSize: [
              'interpolate',
              ['linear'],
              ['zoom'],
              minZoomLevel,
              STOP_PIN_MINIMIZED_START_SCALE,
              STOP_PIN_SWITCH_TO_FULL_PIN_AT_ZOOM,
              STOP_PIN_MINIMIZED_END_SCALE,
            ],
            ...textStyleProps,
          },
        };

        return [minimizedPinLayer, fullPinLayer];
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
