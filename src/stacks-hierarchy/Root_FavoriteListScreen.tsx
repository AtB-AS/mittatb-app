import React from 'react';
import {RootStackScreenProps} from './navigation-types';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import {FavoriteListScreenComponent} from '@atb/screen-components/favorite-list';

type Props = RootStackScreenProps<'Root_FavoriteListScreen'>;

export const Root_FavoriteListScreen = ({navigation}: Props) => {
  const focusRef = useFocusOnLoad(navigation);

  return (
    <FavoriteListScreenComponent
      focusRef={focusRef}
      headerButton="close"
      onPressFavorite={(item) =>
        navigation.navigate('Root_AddEditFavoritePlaceScreen', {
          editItem: item,
          onCompleteRouteName: 'Root_FavoriteListScreen',
        })
      }
      onPressAdd={() =>
        navigation.push('Root_SearchFavoritePlaceScreen', {
          onCompleteRouteName: 'Root_FavoriteListScreen',
        })
      }
      onPressSort={() => navigation.push('Root_SortFavoritesScreen')}
    />
  );
};
