import {translation as _} from '../../commons';
const FavoriteListTexts = {
  header: {
    title: _('Favorittsteder', 'Favourite locations', 'Favorittstadar'),
  },
  favoriteItem: {
    a11yHint: _(
      'Aktivér for å redigere',
      'Activate to edit',
      'Aktivér for å redigere',
    ),
  },
  buttons: {
    changeOrder: _(
      'Endre rekkefølge',
      'Re-arrange favourites',
      'Endre rekkefølge',
    ),
    addFavorite: _(
      'Legg til favorittsted',
      'Add favourite location',
      'Legg til favorittstad',
    ),
  },
  sortableScreen: {
    title: _('Endre rekkefølge', 'Reorder favourites', 'Endre rekkefølge'),
    messages: {
      error: _(
        'Klarte ikke å lagre favoritter. Prøv igjen, eller kontakt kundeservice for hjelp.',
        "Couldn't save your favourites. Please try again or contact customer service for assistance.",
        'Klarte ikkje å lagra favorittar. Prøv igjen, eller kontakt kundeservice for hjelp.',
      ),
    },
    buttons: {
      cancel: _('Avbryt', 'Cancel', 'Avbryt'),
      save: _('Lagre', 'Save', 'Lagre'),
    },
  },
};
export default FavoriteListTexts;
