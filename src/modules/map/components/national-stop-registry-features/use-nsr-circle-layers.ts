import {useThemeContext} from '@atb/theme';
import {NsrProps} from './NationalStopRegistryFeatures';
import {
  getFilterWhichAlsoHidesSelectedFeature,
  getLayerPropsDeterminedByZoomLevel,
  getNsrLayerSourceProps,
  nsrCircleLayers,
} from '@atb-as/mapbox-shared';
import {Props as SymbolLayerProps} from 'node_modules/@rnmapbox/maps/src/components/SymbolLayer';
import {CircleLayerStyleProps} from 'node_modules/@rnmapbox/maps/src/utils/MapboxStyles';
import {useMemo} from 'react';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {getFilterWhichOnlyShowsVisibleIds} from './get-filter-which-only-shows-visible-ids';
import {useFontScale} from '@atb/utils/use-font-scale';

export const useNsrCircleLayers = (
  selectedFeaturePropertyId: NsrProps['selectedFeaturePropertyId'],
  visibleIds: NsrProps['visibleIds'],
): SymbolLayerProps[] => {
  const {theme, themeName} = useThemeContext();
  const {mapbox_nsr_source_layer_id} = useRemoteConfigContext();
  const fontScale = useFontScale();

  return useMemo(
    () =>
      nsrCircleLayers.map((nsrCircleLayer) => {
        const {id, reachFullScaleAtZoomLevel} = nsrCircleLayer;
        const nsrLayerSourceProps = getNsrLayerSourceProps(
          mapbox_nsr_source_layer_id,
          id,
        );

        const filter = getFilterWhichOnlyShowsVisibleIds(
          getFilterWhichAlsoHidesSelectedFeature(
            nsrCircleLayer.filter,
            selectedFeaturePropertyId,
          ),
          visibleIds,
        );

        const {minZoomLevel, style} = getLayerPropsDeterminedByZoomLevel({
          reachFullScaleAtZoomLevel,
          selectedFeaturePropertyId,
          iconFullSize: 11 * fontScale,
        });

        const {iconSize: circleRadius, iconOpacity: circleOpacity} = style;

        const circleLayerStyle: CircleLayerStyleProps = {
          circleRadius,
          circleOpacity,

          circleColor: theme.color.transport.city.background,
          circleStrokeColor: themeName === 'light' ? '#ffffff' : '#000000',
          circleStrokeWidth: 1.1,
          circleTranslate: [0, 0] as const,
          circleEmissiveStrength: 1,
        };

        const circleLayerProps: SymbolLayerProps = {
          ...nsrLayerSourceProps,
          id: id ?? '',
          filter,
          minZoomLevel,
          style: circleLayerStyle,
        };

        return circleLayerProps;
      }),
    [
      fontScale,
      mapbox_nsr_source_layer_id,
      selectedFeaturePropertyId,
      theme.color.transport.city.background,
      themeName,
      visibleIds,
    ],
  );
};
