import {renderHook} from '@testing-library/react-native';
import {Linking} from 'react-native';
import type {PreassignedFareProduct} from '@atb/modules/ticketing';
import {useDeepLinks} from '../use-deep-links';
import {APP_LINK_PREFIX, APP_SCHEME_PREFIX} from '../prefixes';

let mockIsBonusEnabled = false;
let mockPreassignedFareProducts: PreassignedFareProduct[] = [];
let mockCustomerProfile: {debug?: boolean} | undefined = undefined;
let mockAuthenticationType: 'none' | 'anonymous' | 'phone' | 'email' = 'phone';
let mockRequiresLogin = false;

const mockPlace = jest.fn();
const mockReverse = jest.fn();

const mockSelection = {
  id: 'test-selection',
  fareProductTypeConfig: {
    configuration: {
      get requiresLogin() {
        return mockRequiresLogin;
      },
    },
  },
};
const mockForType = jest.fn((_type: string) => ({
  build: () => ({selection: mockSelection}),
}));
const mockEnableFormFactorsInMapFilter = jest.fn((formFactors: string[]) => ({
  mobility: formFactors,
}));

jest.mock('@atb/modules/feature-toggles', () => ({
  useFeatureTogglesContext: () => ({
    isBonusEnabled: mockIsBonusEnabled,
  }),
}));
jest.mock('@atb/modules/auth', () => ({
  useAuthContext: () => ({authenticationType: mockAuthenticationType}),
  isLoggedInAuthenticationType: (authenticationType: string) =>
    authenticationType === 'phone' || authenticationType === 'email',
}));
jest.mock('@atb/api', () => ({
  place: (...args: any[]) => mockPlace(...args),
  reverse: (...args: any[]) => mockReverse(...args),
}));
jest.mock('@atb/modules/ticketing', () => ({
  useGetFareProductsQuery: () => ({data: mockPreassignedFareProducts}),
  useTicketingContext: () => ({customerProfile: mockCustomerProfile}),
}));
jest.mock('@atb/modules/purchase-selection', () => ({
  usePurchaseSelectionBuilder: () => ({forType: mockForType}),
}));
jest.mock('@atb/modules/map', () => ({
  useEnableFormFactorsInMapFilter: () => mockEnableFormFactorsInMapFilter,
}));
// Unused by the hook, but imported by ./utils, and pulls in native modules
jest.mock('@atb/modules/fare-zones-selector', () => ({}));
jest.mock('../prefixes', () => ({
  APP_SCHEME_PREFIX: 'atb://',
  APP_LINK_PREFIX: 'https://app.example',
}));

const TEST_PRODUCT = {
  id: 'P1',
  type: 'single',
  name: {lang: 'no', value: 'Enkeltbillett'},
  version: 'v1',
  limitations: {},
  distributionChannel: ['app'],
} as PreassignedFareProduct;

const getStateFrom = (url: string) => {
  const {result} = renderHook(() => useDeepLinks());
  const {getStateFromPath, config} = result.current;
  return getStateFromPath!(url, config);
};

/**
 * Recursively searches a route object for a screen with a matching `name`.
 */
const findRoute = (state: any, name: string): any =>
  state?.routes?.reduce(
    (found: any, route: any) =>
      found ?? (route.name === name ? route : findRoute(route.state, name)),
    undefined,
  );

/**
 * Runs a url through the linking subscription, like an incoming deep link
 * would, so that async lookups are done before the state is resolved.
 */
const getStateAfterLookupFrom = async (url: string) => {
  const {result} = renderHook(() => useDeepLinks());
  const {subscribe, getStateFromPath, config} = result.current;
  const handled = new Promise<void>((resolve) => subscribe!(() => resolve()));
  onUrl({url: APP_SCHEME_PREFIX + url});
  await handled;
  return getStateFromPath!(url, config);
};

let onUrl: (event: {url: string}) => void = () => {};

beforeEach(() => {
  mockIsBonusEnabled = false;
  mockPreassignedFareProducts = [];
  mockCustomerProfile = undefined;
  mockAuthenticationType = 'phone';
  mockRequiresLogin = false;
  mockForType.mockClear();
  mockEnableFormFactorsInMapFilter.mockClear();
  mockPlace.mockReset();
  mockReverse.mockReset();
  jest
    .spyOn(Linking, 'addEventListener')
    .mockImplementation((_type, callback) => {
      onUrl = callback;
      return {remove: jest.fn()} as any;
    });
});

describe('prefixes', () => {
  it('handles the app scheme', () => {
    const {result} = renderHook(() => useDeepLinks());
    expect(result.current.prefixes![0]).toMatch(/^[a-z-]+:\/\/$/);
  });

  it('handles app links', () => {
    const {result} = renderHook(() => useDeepLinks());
    expect(result.current.prefixes!.slice(1)).toEqual([APP_LINK_PREFIX]);
  });
});

describe('tabs', () => {
  it('opens the profile tab', () => {
    const state = getStateFrom('profile');
    expect(findRoute(state, 'TabNav_ProfileStack')).toEqual({
      name: 'TabNav_ProfileStack',
    });
  });

  it('opens valid fare contracts in the ticketing tab', () => {
    const state = getStateFrom('ticketing');
    expect(
      findRoute(state, 'TicketTabNav_AvailableFareContractsTabScreen'),
    ).toEqual({
      name: 'TicketTabNav_AvailableFareContractsTabScreen',
    });
  });

  it.each(['profile?foo=bar', 'ticketing?foo=bar'])(
    'ignores query params in %s',
    (url) => {
      expect(getStateFrom(url)).toEqual(getStateFrom(url.split('?')[0]));
    },
  );

  it('does not accept an encoded query', () => {
    expect(getStateFrom('profile%3Ffoo=bar')).toBeUndefined();
  });

  it('does not handle unknown paths', () => {
    // The purchase callback is handled by the in-app browser, not navigation
    expect(getStateFrom('purchase-callback')).toBeUndefined();
  });
});

describe('privacy', () => {
  it('opens the privacy screen on top of the profile screen', () => {
    const state = getStateFrom('privacy');
    expect(findRoute(state, 'Profile_PrivacyScreen')).toBeDefined();
  });
});

describe('payment-methods', () => {
  it('opens the payment methods screen on top of the profile screen, without resetting the stack', () => {
    const state = getStateFrom('payment-methods');
    expect(findRoute(state, 'TabNav_ProfileStack')).toEqual({
      name: 'TabNav_ProfileStack',
      params: {screen: 'Profile_PaymentMethodsScreen', initial: false},
    });
  });
});

describe('points', () => {
  it('opens the bonus screen when bonus is enabled', () => {
    mockIsBonusEnabled = true;
    const state = getStateFrom('points');
    expect(findRoute(state, 'Profile_BonusScreen')).toBeDefined();
  });

  it('is not handled when bonus is disabled', () => {
    mockIsBonusEnabled = false;
    expect(getStateFrom('points')).toBeUndefined();
  });
});

describe('purchase-overview', () => {
  it('opens purchase overview for a product sellable in the app', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    const state = getStateFrom('purchase-overview?type=single');
    expect(findRoute(state, 'Root_PurchaseOverviewScreen')).toEqual({
      name: 'Root_PurchaseOverviewScreen',
      params: {selection: mockSelection},
    });
    expect(mockForType).toHaveBeenCalledWith('single');
  });

  it('opens purchase overview for a debug product when the customer is debug', () => {
    mockPreassignedFareProducts = [
      {...TEST_PRODUCT, distributionChannel: ['debug-app']},
    ];
    mockCustomerProfile = {debug: true};
    const state = getStateFrom('purchase-overview?type=single');
    expect(findRoute(state, 'Root_PurchaseOverviewScreen')).toEqual({
      name: 'Root_PurchaseOverviewScreen',
      params: {selection: mockSelection},
    });
  });

  it('opens the login required screen when the product requires login and the user is not logged in', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    mockAuthenticationType = 'anonymous';
    mockRequiresLogin = true;
    const state = getStateFrom('purchase-overview?type=single');
    expect(
      findRoute(state, 'Root_LoginRequiredForFareProductScreen'),
    ).toBeDefined();
    expect(findRoute(state, 'Root_PurchaseOverviewScreen')).toBeUndefined();
  });

  it('opens purchase overview when the product requires login and the user is logged in', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    mockAuthenticationType = 'phone';
    mockRequiresLogin = true;
    const state = getStateFrom('purchase-overview?type=single');
    expect(findRoute(state, 'Root_PurchaseOverviewScreen')).toBeDefined();
    expect(
      findRoute(state, 'Root_LoginRequiredForFareProductScreen'),
    ).toBeUndefined();
  });

  it('opens purchase overview when the product does not require login and the user is not logged in', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    mockAuthenticationType = 'anonymous';
    const state = getStateFrom('purchase-overview?type=single');
    expect(findRoute(state, 'Root_PurchaseOverviewScreen')).toBeDefined();
  });

  it('is not handled when the product is not sellable in the app', () => {
    mockPreassignedFareProducts = [
      {...TEST_PRODUCT, distributionChannel: ['web']},
    ];
    expect(getStateFrom('purchase-overview?type=single')).toBeUndefined();
    expect(mockForType).not.toHaveBeenCalled();
  });

  it('is not handled for an unknown product type', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    expect(getStateFrom('purchase-overview?type=fake')).toBeUndefined();
  });

  it('is not handled without a type', () => {
    mockPreassignedFareProducts = [TEST_PRODUCT];
    expect(getStateFrom('purchase-overview')).toBeUndefined();
  });
});

describe('map', () => {
  it('opens the map with the requested form factors filtered in', () => {
    const state = getStateFrom('map?formFactor=scooter,bicycle');
    expect(findRoute(state, 'Map_RootScreen')).toEqual({
      name: 'Map_RootScreen',
      params: {initialFilters: {mobility: ['SCOOTER', 'BICYCLE']}},
    });
  });

  it('ignores invalid form factors', () => {
    getStateFrom('map?formFactor=scooter,pogo_stick');
    expect(mockEnableFormFactorsInMapFilter).toHaveBeenCalledWith(['SCOOTER']);
  });

  it('opens the map without form factors', () => {
    const state = getStateFrom('map');
    expect(findRoute(state, 'Map_RootScreen')).toBeDefined();
    expect(mockEnableFormFactorsInMapFilter).toHaveBeenCalledWith([]);
  });
});

describe('trip search', () => {
  // As mapped from the `/bff/v2/geocoder/place` response
  const PLACES: Record<string, any> = {
    'NSR:StopPlace:337': {
      id: 'NSR:StopPlace:337',
      name: 'Oslo S',
      label: 'Oslo S, Oslo',
      layer: 'venue',
      coordinates: {latitude: 59.910925, longitude: 10.753276},
      locality: 'Oslo',
      fare_zones: ['RUT:FareZone:4'],
      category: ['railStation'],
      resultType: 'search',
    },
    'NSR:GroupOfStopPlaces:1': {
      id: 'NSR:GroupOfStopPlaces:1',
      name: 'Oslo',
      label: 'Oslo, Oslo',
      layer: 'address',
      coordinates: {latitude: 59.911076, longitude: 10.748128},
      locality: 'Oslo',
      category: [],
      resultType: 'search',
    },
  };

  const ADDRESS = {
    id: 'NSR:Address:1',
    name: 'Kongens gate 1',
    layer: 'address',
    coordinates: {latitude: 63.4326, longitude: 10.3951},
    category: [],
    resultType: 'search',
  };

  beforeEach(() => {
    mockPlace.mockImplementation((ids: string[]) =>
      Promise.resolve(ids.map((id) => PLACES[id]).filter(Boolean)),
    );
    mockReverse.mockResolvedValue([ADDRESS]);
  });

  const tripSearchParams = (state: any) =>
    findRoute(state, 'Dashboard_TripSearchScreen').params;

  it('looks up ids in the geocoder', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromId=NSR:StopPlace:337&toId=NSR:GroupOfStopPlaces:1',
    );
    expect(mockPlace).toHaveBeenCalledWith(['NSR:StopPlace:337']);
    expect(mockPlace).toHaveBeenCalledWith(['NSR:GroupOfStopPlaces:1']);
    expect(tripSearchParams(state)).toEqual({
      fromLocation: PLACES['NSR:StopPlace:337'],
      toLocation: PLACES['NSR:GroupOfStopPlaces:1'],
    });
  });

  it('reverse geocodes coordinates', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromLat=63.4326&fromLon=10.3951&toLat=63.4402&toLon=10.4004',
    );
    expect(mockReverse).toHaveBeenCalledWith({
      latitude: 63.4326,
      longitude: 10.3951,
    });
    expect(mockReverse).toHaveBeenCalledWith({
      latitude: 63.4402,
      longitude: 10.4004,
    });
    expect(tripSearchParams(state)).toEqual({
      fromLocation: ADDRESS,
      toLocation: ADDRESS,
    });
  });

  it('mixes ids and coordinates', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromId=NSR:StopPlace:337&toLat=63.4402&toLon=10.4004',
    );
    expect(tripSearchParams(state)).toEqual({
      fromLocation: PLACES['NSR:StopPlace:337'],
      toLocation: ADDRESS,
    });
  });

  it('leaves out unknown ids', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromId=NSR:StopPlace:99999999&toLat=63.4402&toLon=10.4004',
    );
    expect(tripSearchParams(state)).toEqual({
      fromLocation: undefined,
      toLocation: ADDRESS,
    });
  });

  it('ignores places which do not match the requested id', async () => {
    mockPlace.mockResolvedValue([PLACES['NSR:GroupOfStopPlaces:1']]);
    const state = await getStateAfterLookupFrom(
      'trip-search?fromId=NSR:StopPlace:337&toLat=63.4402&toLon=10.4004',
    );
    expect(tripSearchParams(state).fromLocation).toBeUndefined();
  });

  it('leaves out locations which can not be looked up', async () => {
    mockPlace.mockRejectedValue(new Error('nope'));
    const state = await getStateAfterLookupFrom(
      'trip-search?fromId=NSR:StopPlace:337&toLat=63.4402&toLon=10.4004',
    );
    expect(tripSearchParams(state)).toEqual({
      fromLocation: undefined,
      toLocation: ADDRESS,
    });
  });

  it('leaves out invalid coordinates', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromLat=93.4326&fromLon=10.3951&toLat=63.4402&toLon=10.4004',
    );
    expect(mockReverse).toHaveBeenCalledTimes(1);
    expect(tripSearchParams(state)).toEqual({
      fromLocation: undefined,
      toLocation: ADDRESS,
    });
  });

  it('leaves out half specified coordinates', async () => {
    const state = await getStateAfterLookupFrom(
      'trip-search?fromLat=63.4326&toLat=63.4402&toLon=10.4004',
    );
    expect(mockReverse).toHaveBeenCalledTimes(1);
    expect(tripSearchParams(state)).toEqual({
      fromLocation: undefined,
      toLocation: ADDRESS,
    });
  });

  it('is not handled before the locations are looked up', () => {
    const {result} = renderHook(() => useDeepLinks());
    expect(
      result.current.getStateFromPath!(
        'trip-search?fromId=NSR:StopPlace:337',
        result.current.config,
      ),
    ).toBeUndefined();
  });

  describe('from planner web', () => {
    // As built by the trip search in planner web
    const FROM =
      'fromId=NSR%3AStopPlace%3A337&fromName=Oslo+S&fromLon=10.753276&fromLat=59.910925&fromLayer=venue';
    const TO =
      'toId=NSR%3AGroupOfStopPlaces%3A1&toName=Oslo&toLon=10.748128&toLat=59.911076&toLayer=address';

    it('opens trip search with the locations looked up by id', async () => {
      const state = await getStateAfterLookupFrom(
        `/assistant?${FROM.replace('Oslo+S', 'Other+name')}&${TO}`,
      );
      expect(mockPlace).toHaveBeenCalledWith(['NSR:StopPlace:337']);
      expect(mockPlace).toHaveBeenCalledWith(['NSR:GroupOfStopPlaces:1']);
      expect(mockReverse).not.toHaveBeenCalled();
      expect(tripSearchParams(state).fromLocation).toEqual(
        PLACES['NSR:StopPlace:337'],
      );
      expect(tripSearchParams(state).toLocation).toEqual(
        PLACES['NSR:GroupOfStopPlaces:1'],
      );
    });

    it.each([
      ['from', `/assistant?${TO}`],
      ['to', `/assistant?${FROM}`],
      ['from and to', '/assistant'],
    ])('is not handled without %s', async (_, url) => {
      expect(await getStateAfterLookupFrom(url)).toBeUndefined();
    });

    describe('search time', () => {
      const getSearchTime = async (query: string) =>
        tripSearchParams(
          await getStateAfterLookupFrom(`/assistant?${FROM}&${TO}&${query}`),
        ).searchTime;

      it.each([
        ['departBy', 'departure'],
        ['arriveBy', 'arrival'],
      ])('opens with %s as %s', async (searchMode, option) => {
        expect(
          await getSearchTime(
            `searchMode=${searchMode}&searchTime=1795089600000`,
          ),
        ).toEqual({option, date: '2026-11-19T12:00:00.000Z'});
      });

      it('keeps search times in the past', async () => {
        expect(
          await getSearchTime('searchMode=departBy&searchTime=1577880000000'),
        ).toEqual({option: 'departure', date: '2020-01-01T12:00:00.000Z'});
      });
    });

    describe('filters', () => {
      const getInitialFilters = async (query: string) =>
        tripSearchParams(
          await getStateAfterLookupFrom(`/assistant?${FROM}&${TO}&${query}`),
        ).initialFilters;

      it('opens with the filters from the link', async () => {
        expect(
          await getInitialFilters(
            'filter=bus%2Crail&walkSpeed=1.5&transferSlack=0',
          ),
        ).toEqual({
          transportModes: ['bus', 'rail'],
          travelSearchPreferences: {walkSpeed: 1.5, transferSlack: 0},
        });
      });

      it.each([
        'filter=%2C&walkSpeed=fast&transferSlack=',
        'filter=%2C&walkSpeed=-1&transferSlack=-60',
      ])(
        'leaves out filters which are empty or invalid in %p',
        async (query) => {
          expect(await getInitialFilters(query)).toEqual({
            transportModes: [],
            travelSearchPreferences: {},
          });
        },
      );
    });
  });
});

describe('planner web', () => {
  it('opens the stop place', () => {
    const state = getStateFrom('/departures/NSR:StopPlace:41613');
    expect(findRoute(state, 'Departures_PlaceScreen')).toEqual({
      name: 'Departures_PlaceScreen',
      params: {
        place: {id: 'NSR:StopPlace:41613'},
        selectedQuayId: undefined,
        showOnlyFavoritesByDefault: false,
        mode: 'Departure',
      },
    });
  });

  it('decodes the stop place id', () => {
    const state = getStateFrom('/departures/NSR%3AStopPlace%3A41613');
    expect(findRoute(state, 'Departures_PlaceScreen')?.params).toMatchObject({
      place: {id: 'NSR:StopPlace:41613'},
    });
  });

  it('opens the quay', () => {
    const state = getStateFrom(
      '/departures/NSR:StopPlace:41613?quay=NSR%3AQuay%3A71184',
    );
    expect(findRoute(state, 'Departures_PlaceScreen')?.params).toMatchObject({
      place: {id: 'NSR:StopPlace:41613'},
      selectedQuayId: 'NSR:Quay:71184',
    });
  });

  describe('search time', () => {
    const now = new Date('2026-10-30T12:00:00Z');
    const getSearchTime = (query: string) => {
      jest.useFakeTimers().setSystemTime(now);
      const state = getStateFrom(`/departures/NSR:StopPlace:41613?${query}`);
      jest.useRealTimers();
      return findRoute(state, 'Departures_PlaceScreen')?.params
        .initialSearchTime;
    };

    it('opens with a future search time', () => {
      const searchTime = new Date('2026-10-30T14:00:00Z');
      expect(
        getSearchTime(`searchMode=departBy&searchTime=${searchTime.getTime()}`),
      ).toEqual({option: 'departure', date: '2026-10-30T14:00:00.000Z'});
    });

    it('opens with an earlier search time on the current day', () => {
      // Midnight 30 October in Norway
      const searchTime = new Date('2026-10-29T23:00:00Z');
      expect(
        getSearchTime(`searchMode=departBy&searchTime=${searchTime.getTime()}`),
      ).toEqual({option: 'departure', date: '2026-10-29T23:00:00.000Z'});
    });

    it('falls back to now when the search time is before the current day', () => {
      const searchTime = new Date('2026-10-29T22:59:00Z');
      expect(
        getSearchTime(`searchMode=departBy&searchTime=${searchTime.getTime()}`),
      ).toBeUndefined();
    });

    it.each(['', 'abc', '1793401200000abc', 'NaN', 'Infinity'])(
      'falls back to now with an invalid search time %p',
      (searchTime) => {
        expect(
          getSearchTime(`searchMode=departBy&searchTime=${searchTime}`),
        ).toBeUndefined();
      },
    );
  });

  describe('departure details', () => {
    // Links as built by the trip section in planner web
    const getDetailsItem = (url: string) =>
      findRoute(getStateFrom(url), 'Departures_DepartureDetailsScreen')?.params
        .items[0];

    it('decodes the service journey id', () => {
      expect(
        getDetailsItem(
          '/departures/details/ATB%3AServiceJourney%3A1_1?date=2026-11-16&fromStopPosition=3',
        ),
      ).toMatchObject({serviceJourneyId: 'ATB:ServiceJourney:1_1'});
    });

    it('opens from the first stop', () => {
      expect(
        getDetailsItem(
          '/departures/details/ATB:ServiceJourney:1_1?date=2026-11-16&fromStopPosition=0',
        ),
      ).toEqual({
        serviceJourneyId: 'ATB:ServiceJourney:1_1',
        serviceDate: '2026-11-16',
        fromStopPosition: 0,
        toStopPosition: undefined,
      });
    });

    it('opens from the first stop with legacy quay params', () => {
      expect(
        getDetailsItem(
          '/departures/details/ATB:ServiceJourney:1_1?date=2026-11-16&fromQuayId=NSR:Quay:71184&toQuayId=NSR:Quay:71185',
        ),
      ).toMatchObject({fromStopPosition: 0, toStopPosition: undefined});
    });

    it('is not handled without a date', () => {
      expect(
        getStateFrom(
          '/departures/details/ATB:ServiceJourney:1_1?fromStopPosition=3',
        ),
      ).toBeUndefined();
    });
  });

  it('does not handle ids other than NSR ids', () => {
    expect(getStateFrom('/departures/foo')).toBeUndefined();
  });
});

describe('widget', () => {
  // Links as built by `WidgetViewModel.deepLink` in ios/departureWidget
  const stopParams =
    'stopId=NSR:StopPlace:41613&quayId=NSR:Quay:71184&latitude=63.4326&longitude=10.3951';

  it('opens nearby stop places in favourite mode when there are no favourite departures', () => {
    const state = getStateFrom('widget/addFavoriteDeparture');
    expect(findRoute(state, 'Dashboard_NearbyStopPlacesScreen')).toEqual({
      name: 'Dashboard_NearbyStopPlacesScreen',
      params: {mode: 'Favourite'},
    });
  });

  it('opens the quay with only favourite departures', () => {
    const state = getStateFrom(`widget?${stopParams}`);
    expect(findRoute(state, 'Departures_PlaceScreen')).toEqual({
      name: 'Departures_PlaceScreen',
      params: {
        place: {id: 'NSR:StopPlace:41613'},
        selectedQuayId: 'NSR:Quay:71184',
        showOnlyFavoritesByDefault: true,
        mode: 'Departure',
      },
    });
  });

  it('opens departure details on top of the quay', () => {
    const url =
      `widgetdetails?${stopParams}` +
      '&serviceJourneyId=ATB:ServiceJourney:1_1&date=2026-09-03T07:45:00Z' +
      '&serviceDate=2026-09-03&fromStopPosition=13';

    const state = getStateFrom(url);
    expect(findRoute(state, 'Departures_DepartureDetailsScreen')).toEqual({
      name: 'Departures_DepartureDetailsScreen',
      params: {
        activeItemIndex: 0,
        items: [
          {
            serviceJourneyId: 'ATB:ServiceJourney:1_1',
            serviceDate: '2026-09-03',
            fromStopPosition: 13,
            toStopPosition: undefined,
          },
        ],
      },
    });
  });
});
