import {translation as _} from '../commons';

const FavoriteTexts = {
  chips: {
    currentLocation: _('Posisjon', 'Location', 'Posisjon'),
    mapLocation: _('Velg i kart', 'Select in map', 'Vel i kart'),
    favoriteA11yLabel: (name: string) =>
      _(`Favoritt: ${name}`, `Favourite: ${name}`, `Favoritt: ${name}`),
    editFavorites: _(
      'Endre favorittsteder',
      'Edit favourite places',
      'Endre favorittstadar',
    ),
  },
};
export default FavoriteTexts;
