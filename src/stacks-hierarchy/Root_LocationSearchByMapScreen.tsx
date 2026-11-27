import {FullScreenHeader} from '@atb/components/screen-header';
import {StyleSheet} from '@atb/theme';
import {LocationSearchTexts, useTranslation} from '@atb/translations';
import React, {useCallback} from 'react';
import {View} from 'react-native';
import {ExploreLocationMap} from '@atb/modules/map';
import {Location} from '@atb/modules/favorites';
import {RootStackScreenProps} from '@atb/stacks-hierarchy/navigation-types';
import {usePendingLocationSearchStore} from './Root_LocationSearchByTextScreen/use-location-search-store';
import {HorizontalMarginsView} from '@atb/components/screen-layout';

export type Props = RootStackScreenProps<'Root_LocationSearchByMapScreen'>;

export const Root_LocationSearchByMapScreen: React.FC<Props> = ({
  navigation,
  route: {
    params: {resultKey, initialLocation},
  },
}) => {
  const {setPendingResult} = usePendingLocationSearchStore();

  const onLocationSelect = useCallback(
    (location?: Location) => {
      setPendingResult(resultKey, location);
      navigation.popToTop();
    },
    [resultKey, setPendingResult, navigation],
  );

  const styles = useMapStyles();
  const {t} = useTranslation();
  return (
    <View style={styles.container}>
      <HorizontalMarginsView>
        <FullScreenHeader
          title={t(LocationSearchTexts.mapSelection.header.title)}
          leftButton={{type: 'back'}}
          showBorder={false}
        />
      </HorizontalMarginsView>
      <ExploreLocationMap
        onLocationSelect={onLocationSelect}
        initialLocation={initialLocation}
      />
    </View>
  );
};

const useMapStyles = StyleSheet.createThemeHook(() => ({
  container: {flex: 1},
}));
