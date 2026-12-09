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

// Stop places appear small and grow slowly until STOP_GROW_QUICKLY_FROM_ZOOM, then
// grow quickly to full size (28px) by STOP_FULL_SIZE_AT_ZOOM.
const STOP_GROW_QUICKLY_FROM_ZOOM = 14;
const STOP_FULL_SIZE_AT_ZOOM = 14.4;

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
              // Replaces the shared growth (0.3x to full size over 1.5 zoom levels).
              // Every stop type with an icon appears at 11.5 or earlier, so the
              // stops below ascend.
              iconSize: [
                'interpolate',
                ['linear'],
                ['zoom'],
                minZoomLevel,
                0.25,
                STOP_GROW_QUICKLY_FROM_ZOOM,
                0.5,
                STOP_FULL_SIZE_AT_ZOOM,
                1,
              ],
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
