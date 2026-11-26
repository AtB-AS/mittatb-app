import {Quay, StopPlace} from '@atb/api/types/departures';
import {FullScreenHeader} from '@atb/components/screen-header';
import {StyleSheet, type Theme} from '@atb/theme';
import {DeparturesTexts, useTranslation} from '@atb/translations';
import React, {useState} from 'react';
import {View} from 'react-native';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {ServiceJourneyDeparture} from '@atb/screen-components/travel-details-screens';
import {StopPlaceAndQuaySelection} from './components/StopPlaceAndQuaySelection';
import {QuayView} from './components/QuayView';
import {StopPlacesView} from './components/StopPlacesView';
import type {DepartureSearchTime} from 'src/components/date-selection';
import {useStopsDetailsDataQuery} from './hooks/use-stops-details-data-query';
import {useScrollBorder} from '@atb/utils/use-scroll-border';
import {FullScreenView} from '@atb/components/screen-view';
import {Loading} from '@atb/components/loading';

export type PlaceScreenParams = {
  /**
   * Stop place with quay data, or let them be fetched by stop id.
   */
  place: StopPlace | {id: string};
  selectedQuayId?: string;
  showOnlyFavoritesByDefault?: boolean;
  initialSearchTime?: DepartureSearchTime;
};

const hasLoadedQuays = (
  place: PlaceScreenParams['place'],
): place is StopPlace => 'quays' in place && place.quays !== undefined;

type Props = PlaceScreenParams & {
  onPressQuay?: (quayId: string | undefined) => void;
  onPressDeparture?: (
    items: ServiceJourneyDeparture[],
    activeItemIndex: number,
  ) => void;
};

const getThemeColor = (theme: Theme) => theme.color.background.neutral[1];

export const PlaceScreenComponent = ({
  place: placeParam,
  selectedQuayId,
  showOnlyFavoritesByDefault,
  initialSearchTime,
  onPressQuay,
  onPressDeparture,
}: Props) => {
  const styles = useStyles();
  const {t} = useTranslation();
  const {onScroll, borderStyle} = useScrollBorder();

  const [searchTime, setSearchTime] = useState<DepartureSearchTime>(
    () =>
      initialSearchTime ?? {
        option: 'now',
        date: new Date().toISOString(),
      },
  );
  const [showOnlyFavorites, setShowOnlyFavorites] = useState<boolean>(
    showOnlyFavoritesByDefault || false,
  );

  const {data: stopsDetailsData, isError: isStopsDetailsError} =
    useStopsDetailsDataQuery(hasLoadedQuays(placeParam) ? [] : [placeParam.id]);

  const place = hasLoadedQuays(placeParam)
    ? placeParam
    : stopsDetailsData?.stopPlaces[0];

  if (isStopsDetailsError || (stopsDetailsData && !place)) {
    return (
      <FullScreenView
        focusRef={undefined}
        headerProps={{title: place?.name, leftButton: {type: 'back'}}}
      >
        <MessageInfoBox
          style={styles.messageBox}
          type="error"
          message={t(DeparturesTexts.message.resultNotFound)}
        />
      </FullScreenView>
    );
  }
  if (!place) {
    return (
      <FullScreenView
        focusRef={undefined}
        headerProps={{leftButton: {type: 'back'}}}
      >
        <Loading style={styles.loading} />
      </FullScreenView>
    );
  }
  if (place.quays?.length === 0) {
    return (
      <FullScreenView
        focusRef={undefined}
        headerProps={{title: place.name, leftButton: {type: 'back'}}}
      >
        <MessageInfoBox
          style={styles.messageBox}
          type="info"
          message={t(DeparturesTexts.message.emptyResult)}
        />
      </FullScreenView>
    );
  }

  const navigateToDetails = (
    serviceJourneyId: string,
    serviceDate: string,
    fromStopPosition: number,
  ) => {
    onPressDeparture?.(
      [
        {
          serviceJourneyId,
          serviceDate,
          fromStopPosition,
        },
      ],
      0,
    );
  };

  const navigateToQuay = (quay: Quay) => {
    onPressQuay?.(quay.id);
  };

  const selectedQuay = selectedQuayId
    ? place.quays?.find((q) => q.id === selectedQuayId)
    : undefined;

  return (
    <View style={styles.container}>
      <View style={borderStyle}>
        <FullScreenHeader
          title={place.name}
          leftButton={{type: 'back'}}
          showBorder={false}
        />
        <StopPlaceAndQuaySelection
          place={place}
          selectedQuay={selectedQuay}
          onPress={(quayId) => onPressQuay?.(quayId)}
          style={styles.stopPlaceAndQuaySelection}
          contentContainerStyle={styles.stopPlaceAndQuaySelectionContent}
        />
      </View>

      <View style={styles.quayData}>
        {selectedQuay ? (
          <QuayView
            mode="Departure"
            quay={selectedQuay}
            navigateToDetails={navigateToDetails}
            searchTime={searchTime}
            setSearchTime={setSearchTime}
            showOnlyFavorites={showOnlyFavorites}
            setShowOnlyFavorites={setShowOnlyFavorites}
            testID="departuresContentView"
            stopPlace={place}
            onScroll={onScroll}
            contentContainerStyle={styles.quayDataContent}
          />
        ) : (
          <StopPlacesView
            mode="Departure"
            stopPlaces={[place]}
            navigateToDetails={navigateToDetails}
            navigateToQuay={(_, quay) => navigateToQuay(quay)}
            searchTime={searchTime}
            setSearchTime={setSearchTime}
            showOnlyFavorites={showOnlyFavorites}
            setShowOnlyFavorites={setShowOnlyFavorites}
            testID="departuresContentView"
            onScroll={onScroll}
            contentContainerStyle={styles.quayDataContent}
          />
        )}
      </View>
    </View>
  );
};

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    backgroundColor: getThemeColor(theme).background,
    flex: 1,
  },
  stopPlaceAndQuaySelection: {
    marginBottom: theme.spacing.medium,
  },
  // Padding inside the scroll views, so they still span the full width
  stopPlaceAndQuaySelectionContent: {
    paddingLeft: left,
    paddingRight: right,
  },
  quayData: {flex: 1},
  quayDataContent: {
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
  messageBox: {
    margin: theme.spacing.medium,
  },
  loading: {
    alignSelf: 'center',
    margin: theme.spacing.xLarge,
  },
}));
