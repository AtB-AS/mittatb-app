import {capitalizeFirstLetter} from '@atb/utils/text';
import {translation as _} from '../../commons';
import {orgSpecificTranslations} from '../../orgSpecificTranslations';

const PurchaseOverviewTexts = {
  travelSearchInfo: _(
    'Appen har fylt inn oppstartstidspunkt og holdeplasser for din reise. Vennligst sjekk at detaljene stemmer.',
    'The app has filled in the start time and stops for your journey. Please check that the details are correct.',
    'Appen har fylt inn oppstartstidspunkt og haldeplassar for reisa di. Ver venleg og sjekk at detaljane er korrekte.',
  ),
  errorMessageBox: {
    title: _(
      'Det oppstod en feil',
      'An error occurred',
      'Det oppstod ein feil',
    ),
    message: _(
      'Klarte ikke å søke opp prisen. Prøv igjen, eller kontakt kundeservice for hjelp.',
      "Couldn't look up the price. Please try again, or contact customer service for assistance.",
      'Klarte ikkje å søkje opp prisen. Prøv igjen, eller kontakt kundeservice for hjelp.',
    ),
    productUnavailable: {
      title: (productName: string) =>
        _(
          `${productName} er ikke tilgjengelig på dette tidspunktet`,
          `${productName} is not available at this time`,
          `${productName} er ikkje tilgjengeleg på dette tidspunktet`,
        ),
      message: _(
        `Du må velge en annen billett fra billettoversikten.`,
        `You need to choose a different ticket from the ticket overview.`,
        `Du må velje ein annan billett frå billettoversikta.`,
      ),
    },
  },
  travellers: {
    prefix: _('Nåværende valg: ', 'Current selection: ', 'Noverande val: '),
    noTravellers: _(`Ingen reisende`, `No travellers`, `Ingen reisande`),
    travellersCount: (count: number) =>
      _(`${count} reisende`, `${count} travellers`, `${count} reisande`),
    a11yHint: _(
      'Aktivér for å velge reisende',
      `Activate to select travellers`,
      'Aktivér for å velje reisande',
    ),
  },
  product: {
    a11yHint: _(
      'Aktivér for å velge billettype',
      'Activate to select ticket type',
      'Aktivér for å velje billettype',
    ),
  },
  warning: _(
    'Når du er ute og reiser må du ha med t:kortet som er registrert på din profil.',
    'When traveling, you need to bring the t:card registered on your profile.',
    'Når du er ute og reiser må du ha med t:kortet som er registrert på profilen din.',
  ),
  fromToLabel: {
    from: _('Fra', 'From', 'Frå'),
    to: _('Til', 'To', 'Til'),
  },
  stopPlaces: {
    harborSelection: {
      select: _('Velg kaier', 'Select harbors', 'Vel kaier'),
      noneSelected: {
        text: _('Ingen kai valgt', 'No harbor selected', 'Inga kai valt'),
        a11yLabel: _('Ingen kai valgt', 'No harbor selected', 'Inga kai valt'),
      },
      from: {
        a11yLabel: (harbor?: string) =>
          _(
            `Valgt avreisekai: ${harbor ?? 'Ingen kai valgt'}`,
            `Selected departure harbor: ${harbor ?? 'No harbor selected'}`,
            `Valt avreisekai: ${harbor ?? 'Inga kai valt'}`,
          ),
        a11yHint: _(
          'Aktivér for å velge avreisekai',
          'Activate to select departure harbor',
          'Aktivér for å velje avreisekai',
        ),
      },
      to: {
        a11yLabel: (harbor?: string) =>
          _(
            `Valgt ankomstkai: ${harbor ?? 'Ingen kai valgt'}`,
            `Selected destination harbor: ${harbor ?? 'No harbor selected'}`,
            `Valt framkomstkai: ${harbor ?? 'Inga kai valt'}`,
          ),
        a11yHint: _(
          'Aktivér for å velge ankomstkai',
          'Activate to select destination harbor',
          'Aktivér for å velje framkomstkai',
        ),
      },
    },
  },
  zones: {
    title: {
      single: {
        text: _('Holdeplass/sone', 'Stop/zone', 'Haldeplass/sone'),
        a11yLabel: _(
          'Velg holdeplass eller sone (kun én)',
          'Select stop or zone (only one)',
          'Vel haldeplass eller sone (berre éin)',
        ),
      },
      multiple: {
        text: _('Holdeplass/sone', 'Stop/zone', 'Haldeplass/sone'),
        a11yLabel: _(
          'Velg holdeplass eller soner',
          'Select stop or zones',
          'Vel haldeplassar eller soner',
        ),
      },
      none: {
        text: _('Sone', 'Zone', 'Sone'),
        a11yLabel: _('Sone', 'Zone', 'Sone'),
      },
    },
    zoneName: (zoneName: string) =>
      _(`Sone ${zoneName}`, `Zone ${zoneName}`, `Sone ${zoneName}`),
    a11yLabelPrefixSingle: _('Valgt sone:', 'Selected zone:', 'Vald sone:'),
    a11yLabelPrefixMultiple: _(
      'Valgte soner:',
      'Selected zones:',
      'Valde soner:',
    ),
    a11yHint: _(
      'Aktivér for å velge soner',
      'Activate to select zones',
      'Aktivér for å velje soner',
    ),
  },
  productSelection: {
    title: _('Velg billett', 'Select a ticket', 'Vel billett'),
    descriptionToggle: {
      label: _('Vis info', 'Show info', 'Vis info'),
      a11yLabel: _(
        'Vis informasjon om produkter',
        'Show information about products',
        'Vis informasjon om produkt',
      ),
    },
    a11yTitle: _(
      'Aktiver for å velge billett',
      'Activate to select ticket',
      'Aktivér for å velje billett',
    ),
    forcedChange: {
      title: (category: string) =>
        _(
          `OBS! ${capitalizeFirstLetter(category)} ble endret`,
          `Note! ${capitalizeFirstLetter(category)} was changed`,
          `OBS! ${capitalizeFirstLetter(category)} vart endra`,
        ),
      message: (changedItems: string) =>
        _(
          `${capitalizeFirstLetter(changedItems)} ble endret fordi tidligere valg ikke gjelder for denne billetten.`,
          `${capitalizeFirstLetter(changedItems)} changed because the previous selection doesn't apply to this ticket.`,
          `${capitalizeFirstLetter(changedItems)} vart endra fordi tidlegare val ikkje gjeld for denne billetten.`,
        ),
      items: {
        userProfile: _('reisekategori', 'traveller category', 'reisekategori'),
        zone: _('soner', 'zones', 'soner'),
        supplementProduct: _(
          'tilleggsprodukt',
          'supplement product',
          'tilleggsprodukt',
        ),
      },
    },
  },
  travellerSelection: {
    titleSingle: _('Reisende', 'Traveller', 'Reisande'),
    titleMultiple: _('Reisende', 'Travellers', 'Reisande'),
    travellerCount: (count: number) =>
      _(
        `${count} reisende`,
        count === 1 ? `${count} traveller` : `${count} travellers`,
        `${count} reisande`,
      ),
    a11yLabelPrefixSingle: _(
      'Valgt reisende:',
      'Selected traveller:',
      'Vald reisande:',
    ),
    a11yLabelPrefixMultiple: _(
      'Valgte reisende:',
      'Selected travellers:',
      'Valde reisande:',
    ),
    a11yLabelPrefixNotSelectable: _('Reisende:', 'Traveller:', 'Reisande:'),
    a11yHint: _(
      'Aktiver for å velge reisende',
      'Activate to select traveller',
      'Aktivér for å velje reisande',
    ),
    travellers_title: (numberOfTravellers: number) =>
      _(
        `${numberOfTravellers} reisende`,
        `${numberOfTravellers} travellers`,
        `${numberOfTravellers} reisande`,
      ),
  },
  travellerSelectionSheet: {
    title: _('Reisende', 'Travellers', 'Reisande'),
    close: _('Lukk', 'Close', 'Lukk'),
    confirm: _('Bekreft valg', 'Confirm selection', 'Bekreft valg'),
  },
  startTime: {
    title: _('Oppstartstidspunkt', 'Start time', 'Starttidspunkt'),
    bottomSheetTitle: _(
      'Velg oppstartstidspunkt',
      'Select start time',
      'Vel oppstartstidspunkt',
    ),
    a11yLaterHint: _(
      'Aktiver for å velge oppstartstidspunkt',
      'Activate to select start time',
      'Aktivér for å velje starttidspunkt',
    ),
  },
  departureTime: {
    title: _('Avgang', 'Departure', 'Avgang'),
  },
  summary: {
    price: (priceString: string) =>
      _(
        `Totalt ${priceString} kr`,
        `Total ${priceString} kr`,
        `Totalt ${priceString} kr`,
      ),
    free: _(
      'Denne reisen er gratis og krever ingen billett.',
      'This trip is free and does not require a ticket.',
      'Denne reisa er gratis og krev ingen billett.',
    ),
    button: {
      payment: _('Til betaling', 'To payment', 'Til betaling'),
      sendToOthers: _('Velg mottaker', 'Select recipient', 'Vel mottakar'),
      selectDeparture: _('Velg avgang', 'Select departure', 'Vel avgang'),
    },
    ordinaryPriceA11yLabel: (priceString: string) =>
      _(
        `Ordinær pris ${priceString} kr`,
        `Ordinary price ${priceString} kr`,
        `Ordinær pris ${priceString} kr`,
      ),
  },
  flexDiscount: {
    heading: _('Rabatt', 'Discount', 'Rabatt'),
    expandableLabel: _('Min pris', 'My price', 'Min pris'),
    description: _(
      'Min pris på enkeltbillett voksen baseres på antall kjøpte billetter de siste 14 dagene. Etter tre kjøpte billetter får du en litt lavere pris.',
      'My price on single tickets for adult is based on the number of tickets you have bought in the last 14 days. After three purchased tickets, you get a slightly lower price.',
      'Min pris på enkeltbillett vaksen er basert på antall kjøpte billettar dei siste 14 dagane. Etter tre kjøpte billettar får du ein litt lågare pris.',
    ),
    per: (userProfileName: string) =>
      _(
        `Pr. ${userProfileName}`,
        `Per ${userProfileName}`,
        `Per ${userProfileName}`,
      ),
    discountPercentage: (discount: string) =>
      _(
        `${discount} % rabatt`,
        `${discount} % discount`,
        `${discount} % rabatt`,
      ),
    link: _('Les mer på atb.no', 'Read more on atb.no', 'Les meir på atb.no'),
    a11yHint: _(
      'Aktivér for å lese mer på ekstern side',
      'Activate to read more on external page',
      'Aktiver for å lese meir på ekstern side',
    ),
  },
  onBehalfOf: {
    sectionTitle: _('Kjøp til andre', 'Buy for others', 'Kjøp til andre'),

    sectionSubText: _(
      'Den du kjøper billett til, må være innlogget i AtB-appen for å få billetten.',
      'The person you buy a ticket for, must be logged in to the AtB app to recieve the ticket.',
      'Den du kjøper billett til, må vere logga inn i AtB-appen for å få billetten.',
    ),

    sendToOthersText: _(
      'Send billetten til noen andre',
      'Send the ticket to someone else',
      'Send billetten til nokon andre',
    ),
  },
  ticketInformation: {
    button: _('Om billetten', 'About the ticket', 'Om billetten'),
    informationDetails: {
      title: _('Om billetten', 'About the ticket', 'Om billetten'),
      descriptionHeading: _(
        'Billettbeskrivelse',
        'Ticket description',
        'Billettbeskriving',
      ),
      tipsInformation: _(
        'Generelt om billetter',
        'About tickets in general',
        'Generelt om billettar',
      ),
    },
  },
  messages: {
    selectAtLeastOneTraveller: _(
      'Velg minst én reisende',
      'Select at least one traveller',
      'Vel minst éin reisande',
    ),
    loginRequired: _(
      'Du må være innlogget',
      'You need to be logged in',
      'Du må vere innlogga',
    ),
    loginForFreeReservations: _(
      'Logg inn for å gjøre gratis plassreservasjoner',
      'Log in to make free seat reservations',
      'Logg inn for å gjere gratis plassreservasjonar',
    ),
    multiReservationTitle: _(
      'Vil du reservere for flere?',
      'Do you want to reserve for multiple travellers?',
      'Vil du reservere for fleire?',
    ),
    multiReservation: _(
      'Vil du ha med deg flere må du kontakte kundeservice for gruppebestilling.',
      'If you want to bring more travellers, you need to contact the customer service for group booking.',
      'Vil du ha med deg fleire må du kontakte kundeservice for gruppebestilling.',
    ),
  },
};

export default orgSpecificTranslations(PurchaseOverviewTexts, {
  nfk: {
    warning: _(
      'Når du er ute og reiser må du ha med reisekortet som er registrert på din profil.',
      'When traveling, you need to bring the travel card registered on your profile.',
      'Når du er på reise, må du ha med deg reisekortet som er registrert på profilen din.',
    ),
    onBehalfOf: {
      sectionSubText: _(
        'Den du kjøper billett til, må være innlogget i Reis-appen for å få billetten.',
        'The person you buy a ticket for, must be logged in to the Reis app to get the ticket.',
        'Den du kjøper billett til, må vere logga inn i Reis-appen for å få billetten.',
      ),
    },
    flexDiscount: {
      link: _(
        'Les mer på reisnordland.no',
        'Read more on reisnordland.no',
        'Les meir på reisnordland.no',
      ),
    },
  },
  fram: {
    warning: _(
      'Når du er ute og reiser må du ha med reisekortet som er registrert på din bruker.',
      'When traveling, you need to bring the travel card registered on your user.',
      'Når du er på reise, må du ha med deg reisekortet som er registrert på brukeren din.',
    ),
    onBehalfOf: {
      sectionSubText: _(
        'Den du kjøper billett til, må være innlogget i FRAM-appen for å få billetten.',
        'The person you buy a ticket for, must be logged in to the FRAM app to get the ticket.',
        'Den du kjøper billett til, må vere logga inn i FRAM-appen for å få billetten.',
      ),
    },
    flexDiscount: {
      link: _(
        'Les mer på frammr.no',
        'Read more on frammr.no',
        'Les meir på frammr.no',
      ),
    },
  },
  troms: {
    onBehalfOf: {
      sectionSubText: _(
        'Den du kjøper billett til, må være innlogget i Svipper-appen for å få billetten.',
        'The person you buy a ticket for, must be logged in to the Svipper app to get the ticket.',
        'Den du kjøper billett til, må vere logga inn i Svipper-appen for å få billetten.',
      ),
    },
    flexDiscount: {
      link: _(
        'Les mer på fylkestrafikk.no',
        'Read more on fylkestrafikk.no',
        'Les meir på fylkestrafikk.no',
      ),
    },
  },
});
