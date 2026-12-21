import {
  getCurrentCoordinatesGlobal,
  useGeolocationContext,
} from '@atb/modules/geolocation';

import {FOCUS_ORIGIN} from '@atb/api/bff/geocoder';

import {
  LocationPuck,
  UserTrackingMode,
  Viewport,
  Camera,
  MapView,
  MapState,
} from '@rnmapbox/maps';

import {Feature} from 'geojson';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Platform, View} from 'react-native';
import {MapCameraConfig, getSlightlyRaisedMapPadding} from './MapConfig';
import {MapPropertiesType, MapProps} from './types';

import {
  isFeaturePoint,
  getFeaturesAtClick,
  isQuayFeature,
  mapPositionToCoordinates,
  flyToLocation,
  getFeatureToSelect,
  isParkAndRide,
  isStopPlace,
  isFeatureGeofencingZone,
  isFeatureGeofencingZoneAsTiles,
  isClusterFeature,
} from './utils';

import {
  GeofencingZones,
  MapStateActionType,
  useGeofencingZoneContent,
  useMapViewConfig,
} from '@atb/modules/map';

import {
  isScooter,
  useMapVehicle,
  isStation,
  isBikeStation,
  isVehicle,
  isVirtualStation,
  isActiveBikeTripBooking,
  isActiveTripBooking,
} from '@atb/modules/mobility';

import {Snackbar, useSnackbar, useStableValue} from '@atb/components/snackbar';
import {useActiveShmoBookingQuery} from '@atb/modules/mobility';
import {MobilityTexts} from '@atb/translations/screens/subscreens/MobilityTexts';
import {ThemeIcon} from '@atb/components/theme-icon';
import {ThemedParkingIcon} from '@atb/theme/ThemedAssets';
import {useMapContext} from '@atb/modules/map';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useIsBonusBalanceButtonVisible} from '@atb/modules/bonus';
import {useSafeAreaPadding, useThemeContext} from '@atb/theme';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NationalStopRegistryFeatures} from './components/national-stop-registry-features';
import {OnPressEvent} from 'node_modules/@rnmapbox/maps/src/types/OnPressEvent';
import {
  StationsWithClusters,
  VehiclesAndStations,
  VehiclesWithClusters,
} from './components/mobility/VehiclesAndStations';
import {SelectedFeatureIcon} from './components/SelectedFeatureIcon';
import {ShmoBookingState} from '@atb/api/types/mobility';
import {useStablePreviousValue} from '@atb/utils/use-stable-previous-value';
import {MapBottomSheets} from './MapBottomSheets';

import {MapButtons} from './components/MapButtons';
import {GeofencingZoneCode} from '@atb-as/theme';
import {ShmoTesting} from './components/mobility/ShmoTesting';
import {FareZoneLinesAndLabels} from './components/FareZoneLinesAndLabels';
import {mapZonesToPolygonCollection} from './zone-utils';
import {useFirestoreConfigurationContext} from '@atb/modules/configuration';
import {useTranslation} from '@atb/translations';
import {usePreferencesContext} from '../preferences';
import {useBottomSheetContext} from '@atb/components/bottom-sheet';
import {GeofencingZonesAsTiles} from './components/mobility/GeofencingZonesAsTiles';
import {MapTilePreloader} from './components/MapTilePreloader';
import {isVirtualStationArea} from '../mobility/utils';

export const DEFAULT_ZOOM_LEVEL = 14.5;

export const Map = (props: MapProps) => {
  const {
    includeSnackbar,
    isFocused,
    isMapTabFocused,
    tabBarHeight,
    navigateToShmoSupport,
    navigateToReportShmoDamage,
    navigateToShmoOnboarding,
    navigateToReportParkingViolation,
    navigateToParkingPhoto,
    navigateToScanQrCode,
    navigateToLogin,
    navigateToPaymentMethods,
    navigateToPricingDetails,
  } = props;

  const {
    preferences: {showShmoTesting},
  } = usePreferencesContext();

  const {fareZones} = useFirestoreConfigurationContext();
  const {language, t} = useTranslation();
  const fareZonePolygons = mapZonesToPolygonCollection(fareZones, language);

  const {getCurrentCoordinates} = useGeolocationContext();
  const mapCameraRef = useRef<Camera>(null);
  const mapViewRef = useRef<MapView>(null);
  const mapStateRef = useRef<MapState | null>(null);
  const [initMapLoaded, setInitMapLoaded] = useState(false);
  // Registered by the active trip sheet to re-check geofencing zone warnings
  // when the map is idle. Kept in a ref to avoid re-rendering on every idle.
  const onMapIdleRef = useRef<(() => void) | null>(null);
  const mapViewSizeRef = useRef<{width: number; height: number} | null>(null);
  const {bottomSheetMapRef} = useBottomSheetContext();
  const onPressStartRef = useRef<boolean>(false);

  const {mapFilter, mapState, dispatchMapState, paddingBottomMap} =
    useMapContext();

  const [stalePaddingBottomMap, setStalePaddingBottomMap] =
    useState(paddingBottomMap);

  const startingCoordinates = getCurrentCoordinatesGlobal() || FOCUS_ORIGIN;

  const showVehicles = mapFilter?.mobility.SCOOTER?.showAll ?? false;
  const showFareZones = mapFilter?.showFareZones ?? true;

  const selectedFeature = mapState.feature;

  const selectedFeatureIsAVehicle = isVehicle(selectedFeature);

  const {
    isGeofencingZonesEnabled,
    isGeofencingZonesAsTilesEnabled,
    isMapPitchEnabled,
    isMapTilePreloadingEnabled,
  } = useFeatureTogglesContext();

  const {getGeofencingZoneContent} = useGeofencingZoneContent();
  const {snackbarProps, showSnackbar, hideSnackbar} = useSnackbar();

  const {data: activeShmoBooking} = useActiveShmoBookingQuery(isFocused);

  const isActiveTrip = isActiveTripBooking(activeShmoBooking);
  const isActiveBikeTrip = isActiveBikeTripBooking(activeShmoBooking);

  const showCityBikeStations = mapFilter?.mobility.BICYCLE?.showAll ?? false;
  // Shared cars are just noise during an active city bike trip. They are
  // not relevant for the trip, and are not interactive while a trip is in use.
  // The same filter covers both the stations and the free floating cars.
  const showSharedCars =
    (mapFilter?.mobility.CAR?.showAll ?? false) && !isActiveBikeTrip;
  const showStations = showCityBikeStations || showSharedCars;
  const shouldShowVehiclesAndStations =
    isMapTabFocused && (showVehicles || showSharedCars || showStations);

  const showGeofencingZones =
    isGeofencingZonesEnabled &&
    (selectedFeatureIsAVehicle ||
      (activeShmoBooking?.bookingId !== undefined &&
        activeShmoBooking.state === ShmoBookingState.IN_USE));

  const {
    vehicle,
    isLoading: vehicleIsLoading,
    isError: vehicleError,
  } = useMapVehicle();

  const activeFeatureId =
    activeShmoBooking?.asset.id ?? selectedFeature?.properties?.id;
  const systemId =
    vehicle?.system.id ?? activeShmoBooking?.asset.systemId ?? null;
  const vehicleTypeId =
    vehicle?.vehicleType.id ?? activeShmoBooking?.asset.vehicleTypeId ?? null;

  const {theme} = useThemeContext();
  const {isVisible: isBonusBalanceButtonVisible} =
    useIsBonusBalanceButtonVisible();
  const [bonusButtonHeight, setBonusButtonHeight] = useState(44);
  const {top: safeAreaTop} = useSafeAreaInsets();
  const {top: paddingTop} = useSafeAreaPadding();
  // The compass offset is relative to the safe area, so the safe area inset
  // is subtracted to avoid applying it twice
  const compassOffsetTop = isBonusBalanceButtonVisible
    ? paddingTop - safeAreaTop + bonusButtonHeight + theme.spacing.small
    : 0;
  // Always including the vector sources avoids laggy transitions for iOS (but buggy on Android, so skipped there),
  // and tile requests are only sent when they are used anyway.
  const mapViewConfig = useMapViewConfig({
    includeVehiclesAndStationsVectorSource:
      shouldShowVehiclesAndStations || Platform.OS !== 'android',
    compassOffsetTop,
  });

  const [followUserLocation, setFollowUserLocation] = useState(false);
  const mapPropertiesRef = useRef<MapPropertiesType | null>({
    center: [startingCoordinates.longitude, startingCoordinates.latitude],
    zoom: mapState.customZoomLevel ?? DEFAULT_ZOOM_LEVEL,
  });

  useEffect(() => {
    if (followUserLocation) {
      setStalePaddingBottomMap(paddingBottomMap);
    }
  }, [followUserLocation, paddingBottomMap]);

  const stablePreviousActiveShmoBooking =
    useStablePreviousValue(activeShmoBooking);
  const stableActiveShmoBooking = useStableValue(activeShmoBooking);

  useEffect(() => {
    const wasInUse =
      stablePreviousActiveShmoBooking?.state === ShmoBookingState.IN_USE;
    if (
      !wasInUse &&
      stableActiveShmoBooking?.state === ShmoBookingState.IN_USE
    ) {
      setFollowUserLocation(true);
    }
  }, [stableActiveShmoBooking, stablePreviousActiveShmoBooking]);

  useEffect(() => {
    // hide the snackbar when the bottom sheet is closed
    !selectedFeature && hideSnackbar();
  }, [selectedFeature, hideSnackbar]);

  const showGeofencingZoneSnackbar = useCallback(
    (geofencingZoneCode?: GeofencingZoneCode, isStationParking?: boolean) => {
      const geofencingZoneContent = getGeofencingZoneContent(
        geofencingZoneCode,
        isStationParking,
      );
      showSnackbar({content: geofencingZoneContent, position: 'top'});
    },
    [showSnackbar, getGeofencingZoneContent],
  );

  const showStationParkingSnackbar = useCallback(
    (stationName: string | undefined, parkingSpacesAvailable: number) => {
      // Both come from the map item, which the vector source keeps refreshed, so they are
      // never stale and the count always matches the number rendered on the icon.
      showSnackbar({
        content: {
          iconNode: <ThemeIcon svg={ThemedParkingIcon} size="large" />,
          title: stationName,
          description: t(
            MobilityTexts.freeParkingSpaces(parkingSpacesAvailable),
          ),
        },
        position: 'top',
      });
    },
    [showSnackbar, t],
  );

  const locationArrowOnPress = useCallback(async () => {
    const coordinates = await getCurrentCoordinates(true);
    if (
      activeShmoBooking &&
      activeShmoBooking.state === ShmoBookingState.IN_USE
    ) {
      setFollowUserLocation(true);
    } else {
      if (coordinates) {
        flyToLocation({
          coordinates,
          padding: !selectedFeature
            ? undefined
            : getSlightlyRaisedMapPadding(paddingBottomMap),
          mapCameraRef,
          mapViewRef,
          zoomLevel: DEFAULT_ZOOM_LEVEL + 2.5,
        });
      }
    }
  }, [
    getCurrentCoordinates,
    activeShmoBooking,
    selectedFeature,
    paddingBottomMap,
  ]);

  /**
   * As setting onPress on the GeofencingZones ShapeSource prevents MapView's onPress
   * from being triggered, the onPress logic is handled here instead.
   * This makes it possible to click directly on e.g. bus stops while GeofencingZones are visible.
   * Step 1: query all rendered features
   * Step 2: decide feature to select
   * Step 3: selected the feature
   */

  const onFeatureClick = useCallback(
    async (feature: Feature) => {
      if (!isFeaturePoint(feature)) return;
      if (!showGeofencingZones && !isActiveTrip) return;

      const {coordinates: positionClicked} = feature.geometry;

      const featuresAtClick = await getFeaturesAtClick(feature, mapViewRef);
      if (!featuresAtClick || featuresAtClick.length === 0) return;
      const featureToSelect = getFeatureToSelect(
        featuresAtClick,
        positionClicked,
      );

      hideSnackbar();

      if (isQuayFeature(featureToSelect) && !isActiveTrip) {
        // In this case we might want to either
        // - select a stop place with the clicked quay sorted on top
        // - have a bottom sheet with departures just for the clicked quay
        return; // currently - do nothing
      } else if (
        isVirtualStation(featureToSelect) ||
        isVirtualStationArea(featureToSelect)
      ) {
        showSnackbar({
          content: getGeofencingZoneContent('parking'),
          position: 'top',
        });
      } else if (isFeatureGeofencingZoneAsTiles(featureToSelect)) {
        const {code, station_parking} = featureToSelect.properties;
        showGeofencingZoneSnackbar(code, station_parking);
      } else if (isFeatureGeofencingZone(featureToSelect)) {
        const {code, isStationParking} =
          featureToSelect.properties.geofencingZoneCustomProps;
        showGeofencingZoneSnackbar(code, isStationParking);
      } else if (isScooter(selectedFeature) && !isActiveTrip) {
        // outside of operational area, rules unspecified
        showGeofencingZoneSnackbar(undefined);
      }
    },
    [
      isActiveTrip,
      showGeofencingZones,
      hideSnackbar,
      selectedFeature,
      showGeofencingZoneSnackbar,
      showSnackbar,
      getGeofencingZoneContent,
    ],
  );

  const handleBreakFollow = useCallback(() => {
    setStalePaddingBottomMap(paddingBottomMap);
    setFollowUserLocation(false);
  }, [paddingBottomMap]);

  const onMapItemClick = useCallback(
    async (e: OnPressEvent) => {
      const positionClicked = [e.coordinates.longitude, e.coordinates.latitude];
      const featuresAtClick = e.features;
      if (!featuresAtClick || featuresAtClick.length === 0) return;

      const featureToSelect = getFeatureToSelect(
        featuresAtClick,
        positionClicked,
      );
      if (isFeaturePoint(featureToSelect)) {
        if (isQuayFeature(featureToSelect)) return;

        // Zooming into clusters works during an active trip too, so stations inside
        // them stay reachable.
        if (isClusterFeature(featureToSelect)) {
          dispatchMapState({type: MapStateActionType.None});
          // Camera follows the user while a trip is in use, which would immediately
          // override the zoom below.
          handleBreakFollow();
          const fromZoomLevel = (await mapViewRef.current?.getZoom()) ?? 0;
          const toZoomLevel = getToZoomLevel(
            fromZoomLevel,
            featureToSelect.properties?.cluster_extent_meters,
          );

          flyToLocation({
            coordinates: mapPositionToCoordinates(
              featureToSelect.geometry.coordinates,
            ),
            padding: getSlightlyRaisedMapPadding(paddingBottomMap),
            mapCameraRef,
            mapViewRef,
            zoomLevel: toZoomLevel,
          });
          return;
        }

        if (isActiveTrip) {
          // During a trip, tapping a bike station shows its free parking spaces
          // instead of opening a bottom sheet. Other features stay non-interactive.
          if (isActiveBikeTrip && isBikeStation(featureToSelect)) {
            const {name, num_docks_available} = featureToSelect.properties;
            // Matches the fallback used for the icon in useMapSymbolStyles.
            showStationParkingSnackbar(name, num_docks_available ?? 0);
          }
          return;
        }

        if (isVehicle(featureToSelect)) {
          dispatchMapState({
            type: MapStateActionType.Vehicle,
            feature: featureToSelect,
          });
        } else if (isParkAndRide(featureToSelect)) {
          dispatchMapState({
            type: MapStateActionType.ParkAndRideStation,
            feature: featureToSelect,
          });
        } else if (isStopPlace(featureToSelect)) {
          dispatchMapState({
            type: MapStateActionType.StopPlace,
            feature: featureToSelect,
          });
        } else if (isStation(featureToSelect)) {
          dispatchMapState({
            type: MapStateActionType.Station,
            feature: featureToSelect,
          });
        }
      }
    },
    [
      isActiveTrip,
      isActiveBikeTrip,
      showStationParkingSnackbar,
      handleBreakFollow,
      paddingBottomMap,
      dispatchMapState,
    ],
  );

  return (
    <View style={{flex: 1}}>
      <View style={{flex: 1}}>
        <MapView
          id="mainMap"
          ref={mapViewRef}
          style={{
            flex: 1,
          }}
          pitchEnabled={isMapPitchEnabled}
          onPress={onFeatureClick}
          testID="mapView"
          onLayout={(event) => {
            const {width, height} = event.nativeEvent.layout;
            mapViewSizeRef.current = {width, height};
          }}
          onTouchStart={() => {
            onPressStartRef.current = true;
          }}
          onCameraChanged={(state) => {
            mapStateRef.current = {...state};
            // If a collapse is pending and the camera moves, collapse immediately
            if (onPressStartRef.current && state.gestures.isGestureActive) {
              onPressStartRef.current = false;
              bottomSheetMapRef.current?.collapse();
            }
            if (followUserLocation && activeShmoBooking?.bookingId) {
              mapPropertiesRef.current = {...state.properties};
            }
          }}
          {...mapViewConfig}
          onDidFinishLoadingMap={() => {
            setInitMapLoaded(true);
          }}
          onMapIdle={
            activeShmoBooking?.bookingId
              ? () => onMapIdleRef.current?.()
              : undefined
          }
        >
          <Viewport
            onStatusChanged={(status) => {
              if (status.to.kind === 'idle') {
                handleBreakFollow();
              }
            }}
          />
          <Camera
            ref={mapCameraRef}
            zoomLevel={
              !initMapLoaded
                ? (mapPropertiesRef.current?.zoom ?? DEFAULT_ZOOM_LEVEL)
                : undefined
            }
            pitch={
              isMapPitchEnabled &&
              activeShmoBooking?.state === ShmoBookingState.IN_USE
                ? 60
                : 0
            }
            centerCoordinate={
              !initMapLoaded ? mapPropertiesRef.current?.center : undefined
            }
            padding={
              activeShmoBooking?.bookingId
                ? getSlightlyRaisedMapPadding(
                    followUserLocation
                      ? paddingBottomMap
                      : stalePaddingBottomMap,
                  )
                : undefined
            }
            {...MapCameraConfig}
            followUserLocation={
              !!activeShmoBooking &&
              activeShmoBooking.state === ShmoBookingState.IN_USE &&
              followUserLocation
            }
            followUserMode={UserTrackingMode.FollowWithHeading}
            followPadding={getSlightlyRaisedMapPadding(paddingBottomMap)}
          />
          {showGeofencingZones &&
            !vehicleError &&
            !vehicleIsLoading &&
            (isGeofencingZonesAsTilesEnabled ? (
              <GeofencingZonesAsTiles
                systemId={systemId}
                vehicleTypeId={vehicleTypeId}
              />
            ) : (
              <GeofencingZones
                systemId={systemId}
                vehicleTypeId={vehicleTypeId}
              />
            ))}

          {showFareZones && (
            <FareZoneLinesAndLabels polygonCollection={fareZonePolygons} />
          )}

          <NationalStopRegistryFeatures
            selectedFeaturePropertyId={activeFeatureId}
            onMapItemClick={onMapItemClick}
          />

          {!activeShmoBooking && (
            <SelectedFeatureIcon selectedFeature={selectedFeature} />
          )}

          <LocationPuck puckBearing="heading" puckBearingEnabled={true} />

          {!!shouldShowVehiclesAndStations && (
            <VehiclesAndStations
              selectedFeatureId={activeFeatureId}
              onPress={onMapItemClick}
              showVehicles={showVehicles}
              showCarVehicles={showSharedCars}
              showCityBikeStations={showCityBikeStations}
              showSharedCarStations={showSharedCars}
              showBikeStationParkingInfo={isActiveBikeTrip}
            />
          )}
        </MapView>
        <MapButtons
          locationArrowOnPress={locationArrowOnPress}
          navigateToScanQrCode={navigateToScanQrCode}
          navigateToBonusScreen={props.navigateToBonusScreen}
          onBonusButtonLayoutChange={setBonusButtonHeight}
        />
        {includeSnackbar && (
          <Snackbar
            {...snackbarProps}
            onHideSnackbar={
              isGeofencingZonesAsTilesEnabled ? hideSnackbar : undefined
            }
          />
        )}
        {!!showShmoTesting && (
          <ShmoTesting navigateToShmoSupport={navigateToShmoSupport} />
        )}
      </View>
      <MapBottomSheets
        mapViewRef={mapViewRef}
        mapCameraRef={mapCameraRef}
        onMapIdleRef={onMapIdleRef}
        mapViewSizeRef={mapViewSizeRef}
        mapProps={props}
        tabBarHeight={tabBarHeight}
        navigateToShmoSupport={navigateToShmoSupport}
        navigateToReportShmoDamage={navigateToReportShmoDamage}
        navigateToShmoOnboarding={navigateToShmoOnboarding}
        navigateToReportParkingViolation={navigateToReportParkingViolation}
        navigateToParkingPhoto={navigateToParkingPhoto}
        navigateToScanQrCode={navigateToScanQrCode}
        navigateToLogin={navigateToLogin}
        navigateToPaymentMethods={navigateToPaymentMethods}
        navigateToPricingDetails={navigateToPricingDetails}
        locationArrowOnPress={locationArrowOnPress}
      />
      {!!isMapTilePreloadingEnabled && (
        <MapTilePreloader
          startingCoordinates={startingCoordinates}
          tabBarHeight={tabBarHeight}
          ref={mapStateRef}
        >
          {!!(showVehicles || showSharedCars) && (
            <VehiclesWithClusters
              selectedFeatureId={undefined}
              showVehicles={showVehicles}
              showCarVehicles={showSharedCars}
              hideSymbols={true}
            />
          )}
          {!!showStations && (
            <StationsWithClusters
              selectedFeatureId={undefined}
              showNonVirtualStations={true}
              showCityBikeStations={showCityBikeStations}
              showSharedCarStations={showSharedCars}
              hideSymbols={true}
            />
          )}
        </MapTilePreloader>
      )}
    </View>
  );
};

const DEFAULT_ZOOM_DELTA = 2;

export function getToZoomLevel(
  currentZoom: number,
  clusterExtentMeters?: number | null,
): number {
  const defaultZoom = currentZoom + DEFAULT_ZOOM_DELTA;

  if (
    clusterExtentMeters == null ||
    clusterExtentMeters < 0 ||
    !Number.isFinite(clusterExtentMeters)
  ) {
    return defaultZoom;
  }

  const newZoomLevel: number = (() => {
    if (clusterExtentMeters <= 15) return 19;
    if (clusterExtentMeters <= 30) return 18;
    if (clusterExtentMeters <= 60) return 17;
    if (clusterExtentMeters <= 120) return 16;
    if (clusterExtentMeters <= 250) return 15;
    return defaultZoom;
  })();

  return Math.max(defaultZoom, newZoomLevel);
}
