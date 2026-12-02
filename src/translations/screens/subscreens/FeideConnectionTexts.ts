import {translation as _} from '../../commons';

const FeideConnectionTexts = {
  header: {
    title: _(
      'Feide og skoleskyss',
      'Feide and school transport',
      'Feide og skuleskyss',
    ),
  },
  description: _(
    'Koble til Feide for å hente skoleskyssbilletten din i appen. Du logger inn med Feide, og vi kobler den til kontoen din.',
    'Connect with Feide to get your school transport ticket in the app. You log in with Feide, and we link it to your account.',
    'Koble til Feide for å hente skuleskyssbilletten din i appen. Du loggar inn med Feide, og vi koplar den til kontoen din.',
  ),
  connectButton: _('Koble til Feide', 'Connect with Feide', 'Koble til Feide'),
  connected: {
    title: _('Tilkoblet Feide', 'Connected to Feide', 'Tilkopla Feide'),
    message: _(
      'Kontoen din er koblet til Feide.',
      'Your account is connected to Feide.',
      'Kontoen din er kopla til Feide.',
    ),
  },
  success: {
    title: _('Feide tilkoblet', 'Feide connected', 'Feide tilkopla'),
    message: (name: string) =>
      _(
        `Du er nå koblet til Feide som ${name}.`,
        `You are now connected with Feide as ${name}.`,
        `Du er no kopla til Feide som ${name}.`,
      ),
    messageNoName: _(
      'Du er nå koblet til Feide.',
      'You are now connected with Feide.',
      'Du er no kopla til Feide.',
    ),
  },
  error: _(
    'Klarte ikke å koble til Feide. Prøv igjen.',
    "Couldn't connect with Feide. Please try again.",
    'Klarte ikkje å koble til Feide. Prøv igjen.',
  ),
  alreadyConnectedError: {
    title: _(
      'Feide er allerede i bruk',
      'Feide already in use',
      'Feide er allereie i bruk',
    ),
    message: _(
      'En annen konto er allerede koblet til denne Feide-brukeren. Ta kontakt med kundeservice for hjelp med Feide-tilkobling og skoleskyssbilletter.',
      'Another account is already connected to this Feide user. Contact customer support for help with Feide connection and school transport tickets.',
      'Ein annan konto er allereie kopla til denne Feide-brukaren. Ta kontakt med kundeservice for hjelp med Feide-tilkopling og skuleskyssbillettar.',
    ),
    contactLink: _(
      'Kontakt kundeservice',
      'Contact customer support',
      'Kontakt kundeservice',
    ),
  },
  schoolTransport: {
    available: {
      title: _(
        'Du har rett på skoleskyss',
        'You have school transport rights',
        'Du har rett på skuleskyss',
      ),
      message: _(
        'Du har rett på skoleskyss. Vil du flytte den til denne kontoen?',
        'You have school transport rights. Move them to this account?',
        'Du har rett på skuleskyss. Vil du flytte den til denne kontoen?',
      ),
      claimButton: _(
        'Flytt til denne kontoen',
        'Move to this account',
        'Flytt til denne kontoen',
      ),
    },
    done: {
      title: _(
        'Skoleskyssbilletten er klar',
        'Your school ticket is ready',
        'Skuleskyssbilletten er klar',
      ),
      message: _(
        'Skoleskyssbilletten din ligger på denne kontoen.',
        'Your school ticket is on this account.',
        'Skuleskyssbilletten din ligg på denne kontoen.',
      ),
    },
    inProgress: _(
      'Vi flytter skoleskyssbilletten din til denne kontoen. Dette kan ta litt tid.',
      'We are moving your school ticket to this account. This may take a little while.',
      'Vi flyttar skuleskyssbilletten din til denne kontoen. Dette kan ta litt tid.',
    ),
    conflict: _(
      'Vi klarte ikke å flytte skoleskyssbilletten automatisk. Ta kontakt med kundeservice for hjelp.',
      "We couldn't move your school ticket automatically. Contact customer support for help.",
      'Vi klarte ikkje å flytte skuleskyssbilletten automatisk. Ta kontakt med kundeservice for hjelp.',
    ),
    failed: _(
      'Noe gikk galt da vi skulle flytte skoleskyssbilletten din. Prøv igjen.',
      'Something went wrong while moving your school ticket. Please try again.',
      'Noko gjekk gale då vi skulle flytte skuleskyssbilletten din. Prøv igjen.',
    ),
    retryButton: _('Prøv igjen', 'Try again', 'Prøv igjen'),
    loadError: _(
      'Klarte ikke å hente informasjon om skoleskyss.',
      "Couldn't load school transport information.",
      'Klarte ikkje å hente informasjon om skuleskyss.',
    ),
  },
};

export default FeideConnectionTexts;
