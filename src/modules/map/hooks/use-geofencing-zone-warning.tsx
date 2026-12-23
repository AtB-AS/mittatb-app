import {RefObject, useEffect, useRef, useState} from 'react';
import {MapView} from '@rnmapbox/maps';
import {useGeolocationContext} from '@atb/modules/geolocation';
import {
  getFeaturesAtPoint,
  getFeatureToSelect,
  isFeatureGeofencingZone,
  isFeatureGeofencingZoneAsTiles,
} from '../utils';
import {
  GeofencingZoneContent,
  useGeofencingZoneContent,
} from './use-geofencing-zone-content';
import {isVirtualStationArea} from '@atb/modules/mobility';
import {throttle} from '@atb/utils/throttle';
import {Coordinates} from '@atb/utils/coordinates';
import {GeofencingZoneCode} from '@atb-as/theme';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useAppStateStatus} from '@atb/utils/use-app-state-status';
import {
  geofencingZonesAsTilesFillLayerId,
  geofencingZonesAsTilesMinZoomLevel,
  virtualStationAreaFillLayerId,
} from '../components/mobility/GeofencingZonesAsTiles';
import {geofencingZoneFillLayerId} from '../components/mobility/GeofencingZones';

export const useGeofencingZoneWarning = (
  vehicleId?: string,
  mapViewRef?: RefObject<MapView | null>,
  onMapIdleRef?: RefObject<(() => void) | null>,
  mapViewSizeRef?: RefObject<{width: number; height: number} | null>,
) => {
  const {isGeofencingZonesAsTilesEnabled} = useFeatureTogglesContext();
  const [geofencingZoneWarning, setGeofencingZoneWarning] =
    useState<GeofencingZoneContent | null>(null);
  const {getGeofencingZoneContent} = useGeofencingZoneContent();
  const {location} = useGeolocationContext();
  const appStateStatus = useAppStateStatus();
  // Key of the currently shown warning, used to avoid replacing the state with
  // an identical warning, which would re-render the sheet on every check.
  const warningKeyRef = useRef<string | null>(null);
  const setWarning = (
    key: string | null,
    getContent: () => GeofencingZoneContent | null,
  ) => {
    if (warningKeyRef.current === key) return;
    warningKeyRef.current = key;
    setGeofencingZoneWarning(getContent());
  };

  const throttledCallback = useRef(
    throttle(async (coordinates: Coordinates) => {
      if (!mapViewRef?.current) return null;

      // Only rendered features can be queried. If zones are not rendered at
      // the user's position (off-screen, or zoomed out), keep the current
      // warning instead of clearing it.
      const canQueryZones = await areZonesRenderedAtPoint(
        mapViewRef.current,
        mapViewSizeRef?.current ?? null,
        coordinates,
        isGeofencingZonesAsTilesEnabled,
      );
      if (!canQueryZones) return;

      const featuresAtLocation = await getFeaturesAtPoint(
        [coordinates.longitude, coordinates.latitude],
        mapViewRef,
        undefined,
        isGeofencingZonesAsTilesEnabled
          ? [geofencingZonesAsTilesFillLayerId, virtualStationAreaFillLayerId]
          : [geofencingZoneFillLayerId],
      );

      const geofencingZoneFeatures = featuresAtLocation?.filter((feature) =>
        isGeofencingZonesAsTilesEnabled
          ? isFeatureGeofencingZoneAsTiles(feature) ||
            isVirtualStationArea(feature)
          : isFeatureGeofencingZone(feature) &&
            feature?.properties?.geofencingZoneCustomProps?.code,
      );

      if (!geofencingZoneFeatures || geofencingZoneFeatures.length === 0) {
        setWarning(null, () => null);
        return;
      }

      const featureToSelect = getFeatureToSelect(geofencingZoneFeatures, [
        coordinates.longitude,
        coordinates.latitude,
      ]);

      const featProps = featureToSelect?.properties;
      const code: GeofencingZoneCode =
        (isGeofencingZonesAsTilesEnabled
          ? isVirtualStationArea(featureToSelect)
            ? 'parking'
            : featProps?.code
          : featProps?.geofencingZoneCustomProps?.code) ?? 'allowed';

      if (code !== 'allowed') {
        const isStationParking: boolean =
          (isGeofencingZonesAsTilesEnabled
            ? featProps?.station_parking
            : featProps?.geofencingZoneCustomProps?.isStationParking) ?? false;

        setWarning(`${code}:${isStationParking}`, () =>
          getGeofencingZoneContent(code, isStationParking),
        );
      } else {
        setWarning(null, () => null);
      }
    }, 1000),
  ).current;

  // Re-check the warning on location change and app foreground, since the
  // rendered zones may have been outdated at the last location update.
  useEffect(() => {
    if (appStateStatus !== 'active') return;
    if (location?.coordinates) {
      throttledCallback(location.coordinates);
    }
  }, [
    location?.coordinates,
    throttledCallback,
    vehicleId,
    mapViewRef,
    appStateStatus,
  ]);

  // Also re-check when the map is idle. Registered through a ref instead of
  // state/props so that map idle events don't cause re-renders.
  useEffect(() => {
    if (!onMapIdleRef || appStateStatus !== 'active') return;
    const coordinates = location?.coordinates;
    const onMapIdle = () => {
      if (coordinates) throttledCallback(coordinates);
    };
    onMapIdleRef.current = onMapIdle;
    return () => {
      if (onMapIdleRef.current === onMapIdle) onMapIdleRef.current = null;
    };
  }, [onMapIdleRef, location?.coordinates, throttledCallback, appStateStatus]);

  return {geofencingZoneWarning};
};

const areZonesRenderedAtPoint = async (
  mapView: MapView,
  mapViewSize: {width: number; height: number} | null,
  coordinates: Coordinates,
  isGeofencingZonesAsTilesEnabled: boolean,
) => {
  if (!mapViewSize) return false;
  try {
    if (isGeofencingZonesAsTilesEnabled) {
      const zoom = await mapView.getZoom();
      if (zoom < geofencingZonesAsTilesMinZoomLevel) return false;
    }
    const [x, y] = await mapView.getPointInView([
      coordinates.longitude,
      coordinates.latitude,
    ]);
    return (
      x >= 0 && x <= mapViewSize.width && y >= 0 && y <= mapViewSize.height
    );
  } catch {
    return false;
  }
};
