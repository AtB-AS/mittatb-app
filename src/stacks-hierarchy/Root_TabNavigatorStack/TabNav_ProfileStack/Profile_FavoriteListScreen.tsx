import React from 'react';
import {ProfileScreenProps} from './navigation-types';
import {useFocusOnLoad} from '@atb/utils/use-focus-on-load';
import {FavoriteListScreenComponent} from '@atb/screen-components/favorite-list';

type Props = ProfileScreenProps<'Profile_FavoriteListScreen'>;

export const Profile_FavoriteListScreen = ({navigation}: Props) => {
  const focusRef = useFocusOnLoad(navigation);

  return (
    <FavoriteListScreenComponent
      focusRef={focusRef}
      onPressFavorite={(item) =>
        navigation.navigate('Root_AddEditFavoritePlaceScreen', {
          editItem: item,
        })
      }
      onPressAdd={() => navigation.push('Root_SearchFavoritePlaceScreen', {})}
      onPressSort={() => navigation.push('Profile_SortFavoritesScreen')}
    />
  );
};
