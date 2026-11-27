import React, {JSX, useRef} from 'react';
import {DeparturesTexts, dictionary, useTranslation} from '@atb/translations';
import {Quay, StopPlace} from '@atb/api/types/departures';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {Feature, Point} from 'geojson';
import {Location, SearchLocation} from '@atb/modules/favorites';
import {NavigateToTripSearchCallback} from '../types';
import {isDefined} from '@atb/utils/presence';
import {
  StopPlacesSheetView,
  useStopsDetailsDataQuery,
} from '@atb/screen-components/place-screen';
import {
  BottomSheetHeaderType,
  MapBottomSheet,
} from '@atb/components/bottom-sheet';
import {Loading} from '@atb/components/loading';

type DeparturesDialogSheetProps = {
  onClose: () => void;
  distance: number | undefined;
  stopPlaceFeature: Feature<Point>;
  navigateToQuay: (stopPlace: StopPlace, quay: Quay) => void;
  navigateToDetails: (
    serviceJourneyId: string,
    serviceDate: string,
    fromStopPosition: number,
  ) => void;
  navigateToTripSearch: NavigateToTripSearchCallback;
  navigateToScanQrCode: () => void;
  tabBarHeight: number | undefined;
  locationArrowOnPress: () => void;
};

export const DeparturesDialogSheet = ({
  onClose,
  distance,
  stopPlaceFeature,
  navigateToDetails,
  navigateToQuay,
  navigateToTripSearch,
  navigateToScanQrCode,
  locationArrowOnPress,
}: DeparturesDialogSheetProps) => {
  const {t} = useTranslation();
  const searchDateRef = useRef(new Date().toISOString());
  const [longitude, latitude] = stopPlaceFeature.geometry.coordinates;

  const stopPlaceIds = getStopPlaceIds(stopPlaceFeature);

  const {
    data: stopDetailsData,
    status: stopDetailsStatus,
    refetch: refetchStopDetails,
  } = useStopsDetailsDataQuery(stopPlaceIds);

  const thereIsSomeQuays = stopDetailsData?.stopPlaces?.some(
    (sp) => sp.quays?.length,
  );

  const stopPlaceGeoLocation: Location | undefined =
    (stopPlaceFeature.properties && {
      ...(stopPlaceFeature.properties as SearchLocation),
      label: stopPlaceFeature.properties.name,
      coordinates: {latitude, longitude},
      resultType: 'search',
    }) ||
    undefined;

  let StopPlaceViewOrError: JSX.Element = <></>;

  {
    if (stopDetailsStatus === 'success') {
      if (thereIsSomeQuays) {
        StopPlaceViewOrError = (
          <StopPlacesSheetView
            stopPlaces={stopDetailsData?.stopPlaces}
            showTimeNavigation={false}
            navigateToDetails={navigateToDetails}
            navigateToQuay={navigateToQuay}
            searchTime={searchDateRef.current}
            testID="departuresContentView"
            distance={distance}
            setTravelTarget={(target) => {
              stopPlaceGeoLocation &&
                navigateToTripSearch(stopPlaceGeoLocation, target);
            }}
          />
        );
      } else {
        StopPlaceViewOrError = (
          <MessageInfoBox
            type="info"
            message={t(DeparturesTexts.message.emptyResult)}
          />
        );
      }
    } else if (stopDetailsStatus === 'error') {
      StopPlaceViewOrError = (
        <MessageInfoBox
          type="error"
          message={t(DeparturesTexts.message.resultFailed)}
          onPressConfig={{
            action: refetchStopDetails,
            text: t(dictionary.retry),
          }}
        />
      );
    } else if (stopDetailsStatus === 'pending') {
      StopPlaceViewOrError = <Loading size="large" />;
    }
  }

  return (
    <MapBottomSheet
      snapPoints={['50%', '90%']}
      canMinimize={true}
      enablePanDownToClose={false}
      enableDynamicSizing={false}
      closeCallback={onClose}
      allowBackgroundTouch={true}
      heading={
        stopPlaceFeature.properties?.name ??
        stopDetailsData?.stopPlaces[0]?.name
      }
      bottomSheetHeaderType={BottomSheetHeaderType.Close}
      locationArrowOnPress={locationArrowOnPress}
      navigateToScanQrCode={navigateToScanQrCode}
    >
      {StopPlaceViewOrError}
    </MapBottomSheet>
  );
};

const getStopPlaceIds = (feature: Feature<Point>): string[] => {
  const stopPlaceId: string | undefined = feature.properties?.['id'];
  const adjSitesRaw: string | undefined = feature.properties?.['adjacentSites'];

  let adjacentSiteIds: string[];
  try {
    adjacentSiteIds = adjSitesRaw ? JSON.parse(adjSitesRaw) : [];
  } catch {
    adjacentSiteIds = [];
  }
  return [stopPlaceId, ...adjacentSiteIds].filter(isDefined);
};
