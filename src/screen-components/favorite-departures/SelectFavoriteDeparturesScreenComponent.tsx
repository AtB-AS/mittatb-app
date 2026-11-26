import {Quay, StopPlace} from '@atb/api/types/departures';
import {FullScreenHeader} from '@atb/components/screen-header';
import {StyleSheet} from '@atb/theme';
import {DeparturesTexts, useTranslation} from '@atb/translations';
import React from 'react';
import {View} from 'react-native';
import {MessageInfoBox} from '@atb/components/message-info-box';
import {useStopsDetailsDataQuery} from '../place-screen';
import {FavoriteLineList} from './components/FavoriteLineList';
import {useScrollBorder} from '@atb/utils/use-scroll-border';

export type SelectFavoriteDeparturesScreenParams = {
  stopPlace: StopPlace;
  selectedQuay?: Quay;
  limitPerQuay: number;
  addedFavoritesVisibleOnDashboard?: boolean;
};

type Props = SelectFavoriteDeparturesScreenParams & {
  onComplete: () => void;
  onNavigateToQuay: (quay: Quay) => void;
};

export const SelectFavoriteDeparturesScreenComponent = ({
  stopPlace,
  selectedQuay,
  limitPerQuay,
  addedFavoritesVisibleOnDashboard,
  onComplete,
  onNavigateToQuay,
}: Props) => {
  const styles = useStyles();
  const {t} = useTranslation();
  const {onScroll, isScrolled} = useScrollBorder();

  const {data: stopsDetailsData, isError: isStopsDetailsError} =
    useStopsDetailsDataQuery(
      stopPlace.quays === undefined ? [stopPlace.id] : [],
    );

  let missingStopData = false;

  if (stopsDetailsData && stopPlace.quays === undefined) {
    if (stopsDetailsData.stopPlaces[0].quays?.length) {
      stopPlace = stopsDetailsData.stopPlaces[0];
    } else {
      missingStopData = true;
    }
  }

  if (isStopsDetailsError || missingStopData) {
    return (
      <View style={styles.container}>
        <FullScreenHeader title={stopPlace.name} leftButton={{type: 'back'}} />
        <View style={styles.content}>
          <MessageInfoBox
            style={styles.messageBox}
            type="error"
            message={t(DeparturesTexts.message.resultNotFound)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FullScreenHeader
        title={stopPlace.name}
        leftButton={{type: 'back'}}
        showBorder={isScrolled}
      />
      <View style={styles.quayData}>
        <FavoriteLineList
          stopPlace={stopPlace}
          selectedQuay={selectedQuay}
          limitPerQuay={limitPerQuay}
          addedFavoritesVisibleOnDashboard={addedFavoritesVisibleOnDashboard}
          testID="lineList"
          onNavigateToQuay={onNavigateToQuay}
          onComplete={onComplete}
          onScroll={onScroll}
          contentContainerStyle={styles.quayDataContent}
        />
      </View>
    </View>
  );
};

const useStyles = StyleSheet.createThemeHook((theme, {left, right}) => ({
  container: {
    flex: 1,
  },
  closeButton: {
    marginTop: theme.spacing.medium,
    marginBottom: theme.spacing.medium,
    paddingHorizontal: theme.spacing.medium,
  },
  stopPlaceAndQuaySelection: {
    paddingBottom: theme.spacing.medium,
  },
  quayData: {flex: 1},
  // Padding inside the list, so it still spans the full width
  quayDataContent: {
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
  content: {
    flex: 1,
    paddingLeft: left - theme.spacing.medium,
    paddingRight: right - theme.spacing.medium,
  },
  messageBox: {
    margin: theme.spacing.medium,
  },
}));
