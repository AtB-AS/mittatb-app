import {translation as _} from '../commons';

const DashboardTexts = {
  header: {
    title: _('Reise', 'Travel', 'Reise'),
    accessibility: {
      logo: _('Nullstill reisesøk', 'Reset search', 'Nullstill reisesøk'),
    },
  },
  buyButton: _('Kjøp billetter', 'Buy tickets', 'Kjøp billettar'),
  announcements: {
    header: _('Aktuelt', 'Latest', 'Aktuelt'),
    button: {
      accessibility: _(
        'Aktiver for å lese mer',
        'Activate to read more',
        'Aktiver for å lese meir',
      ),
    },
    announcement: {
      closeA11yLabel: _('Lukk melding', 'Close announcement', 'Lukk melding'),
    },
    buttonAction: {
      a11yHint: {
        external: _(
          `Aktiver for å lese mer på ekstern side`,
          `Activate to read more (external content)`,
          `Aktiver for å lese meir på ekstern side`,
        ),
        deeplink: _(
          'Aktiver for å åpne lenke',
          'Activate to open link',
          'Aktiver for å opne lenke',
        ),
        bottom_sheet: _(
          `Aktiver for å lese mer`,
          `Activate to read more`,
          `Aktiver for å lese meir`,
        ),
      },
      defaultLabel: (announcementTitle?: string) =>
        announcementTitle
          ? _(
              `Les mer om ${announcementTitle}`,
              `Read more about ${announcementTitle}`,
              `Les meir om ${announcementTitle}`,
            )
          : _('Les mer', 'Read more', 'Les meir'),
    },
  },
  bonus: {
    header: _('AtB Bonus', 'AtB Bonus', 'AtB Bonus'),
    button: _('Til AtB Bonus', 'To AtB Bonus', 'Til AtB Bonus'),
  },
};

export default DashboardTexts;
