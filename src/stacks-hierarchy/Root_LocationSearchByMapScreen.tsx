import {FullScreenHeader} from '@atb/components/screen-header';
import {StyleSheet} from '@atb/theme';
import React, {useCallback} from 'react';
import {View} from 'react-native';
import {ExploreLocationMap} from '@atb/modules/map';
import {Location} from '@atb/modules/favorites';
import {RootStackScreenProps} from '@atb/stacks-hierarchy/navigation-types';
import {usePendingLocationSearchStore} from './Root_LocationSearchByTextScreen/use-location-search-store';

export type Props = RootStackScreenProps<'Root_LocationSearchByMapScreen'>;

export const Root_LocationSearchByMapScreen: React.FC<Props> = ({
  navigation,
  route: {
    params: {resultKey, title, initialLocation},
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
  return (
    <View style={styles.container}>
      <FullScreenHeader
        title={title}
        leftButton={{type: 'back'}}
        showBorder={false}
      />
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
