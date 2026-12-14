import {translation as _} from '../commons';

const StoredTripPatternsTexts = {
  saveTripPatternButton: {
    saveTrip: {
      text: _('Lagre reise', 'Save trip', 'Lagre reise'),
      a11yHint: _(
        'Reise er ikke lagret. Aktivér for å lagre reise',
        'Trip is not saved. Activate to save trip',
        'Reise er ikke lagret. Aktivér for å lagre reise',
      ),
      a11yAnnouncement: _(
        'Reise lagret. Aktivér igjen for å fjern lagret reise',
        'Trip saved. Activate again to remove saved trip',
        'Reise lagret. Aktivér igjen for å fjern lagret reise',
      ),
    },
    removeTrip: {
      text: _('Fjern lagret reise', 'Remove saved trip', 'Fjern lagret reise'),
      a11yHint: _(
        'Reise er lagret. Aktivér for å fjern lagret reise',
        'Activate to remove saved trip',
        'Reise er lagret. Aktivér for å fjern lagret reise',
      ),
      a11yAnnouncement: _(
        'Reise fjernet. Aktivér igjen for å lagre reise',
        'Trip removed. Activate again to save trip',
        'Reise fjernet. Aktivér igjen for å lagre reise',
      ),
    },
  },
  dashboard: {
    header: _('Lagrede reiser', 'Saved trips', 'Lagrede reiser'),
    removeTrip: {
      text: _('Fjern lagret reise', 'Remove saved trip', 'Fjern lagret reise'),
    },
  },
  removeAlert: {
    header: {
      text: _(
        'Fjern lagret reise?',
        'Remove saved trip?',
        'Fjern lagret reise?',
      ),
    },
    removeButton: {
      text: _('Fjern lagret reise', 'Remove saved trip', 'Fjern lagret reise'),
    },
    cancelButton: {
      text: _('Avbryt', 'Cancel', 'Avbryt'),
    },
  },
};

export default StoredTripPatternsTexts;
