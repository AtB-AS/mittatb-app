import {useCallback, useRef} from 'react';
import {Linking} from 'react-native';
import {RootStackParamList} from '@atb/stacks-hierarchy';
import type {NavigationState, PartialState} from '@react-navigation/routers';
import {
  // eslint-disable-next-line rulesdir/navigation-only-in-screens
  LinkingOptions,
  Route,
  PartialRoute,
} from '@react-navigation/native';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {
  AuthenticationType,
  useAuthContext,
  isLoggedInAuthenticationType,
} from '@atb/modules/auth';
import {
  CustomerProfile,
  logPaymentAgreementVippsReturn,
  PreassignedFareProduct,
  useGetFareProductsQuery,
  useTicketingContext,
} from '@atb/modules/ticketing';
import {isProductSellableInApp} from '@atb/utils/is-product-sellable-in-app';
import {DeepLink, parseDeepLink} from './parse-deep-link';
import {
  parseParamAsFormFactors,
  parseParamAsInt,
  parseParamAsSearchTime,
  parseParamsAsTravelSearchFilters,
  parseParamsAsTripSearchTime,
} from './utils';
import {initialUrl} from './initial-url';
import {APP_LINK_PREFIX, APP_SCHEME_PREFIX} from './prefixes';
import type {DepartureSearchTime} from '@atb/components/date-selection';
import {
  resolveTripSearchLocations,
  TripSearchLocations,
} from './resolve-trip-search-locations';
import {ServiceJourneyDeparture} from '@atb/screen-components/travel-details-screens';
import {usePurchaseSelectionBuilder} from '@atb/modules/purchase-selection';
import {PurchaseSelectionEmptyBuilder} from '@atb/modules/purchase-selection';
import {MapFilterType, useEnableFormFactorsInMapFilter} from '../map';
import {FormFactor} from '@atb/api/types/generated/mobility-types_v2';
// eslint-disable-next-line no-restricted-imports
import type {TripSearchScreenParams} from '@atb/stacks-hierarchy/Root_TabNavigatorStack/TabNav_DashboardStack';

type ResultState = PartialState<NavigationState> & {
  state?: ResultState;
};

export function useDeepLinks() {
  const {isBonusEnabled} = useFeatureTogglesContext();
  const {data: preassignedFareProducts} = useGetFareProductsQuery();
  const {customerProfile} = useTicketingContext();
  const {authenticationType} = useAuthContext();
  const purchaseSelectionBuilder = usePurchaseSelectionBuilder();
  const enableFormFactorsInMapFilter = useEnableFormFactorsInMapFilter();

  const tripSearchLocationsRef = useRef<TripSearchLocations>(undefined);

  /**
   * Asynchronous work that happends before getStateFromPath is called.
   */
  const prepare = useCallback(async (url: string) => {
    let pathAndQuery = url.replace(APP_SCHEME_PREFIX, '');
    if (APP_LINK_PREFIX)
      pathAndQuery = pathAndQuery.replace(APP_LINK_PREFIX, '');
    const {path, params} = parseDeepLink(pathAndQuery);

    if (path === 'trip-search' || path === 'assistant') {
      tripSearchLocationsRef.current = await resolveTripSearchLocations(params);
    }
    if (path === 'payment-methods') {
      logPaymentAgreementVippsReturn();
    }
  }, []);

  const subscribe = useCallback(
    (listener: (url: string) => void) => {
      const subscription = Linking.addEventListener('url', ({url}) => {
        prepare(url).then(() => listener(url));
      });
      return () => subscription.remove();
    },
    [prepare],
  );

  const linkingOptions: LinkingOptions<RootStackParamList> = {
    prefixes: [
      APP_SCHEME_PREFIX,
      ...(APP_LINK_PREFIX ? [APP_LINK_PREFIX] : []),
    ],
    getInitialURL: async () => {
      const url = await initialUrl;
      if (url) await prepare(url);
      return url;
    },
    subscribe,
    getStateFromPath(pathAndQuery) {
      const {path, params} = parseDeepLink(pathAndQuery);

      const stopId = path.match(/^departures\/(NSR:[^/]+)$/)?.[1];
      if (stopId)
        return routeForDepartures(
          'departures',
          {...params, stopId, quayId: params.quay},
          parseParamAsSearchTime(params.searchTime),
        );

      const serviceJourneyId = path.match(
        /^departures\/details\/([^/]+)$/,
      )?.[1];
      if (serviceJourneyId)
        return routeForDepartureDetails(serviceJourneyId, params);

      switch (path) {
        case 'profile':
          return routeForProfile();
        case 'ticketing':
          return routeForTicketing();
        case 'map':
          return routeForMap(params, enableFormFactorsInMapFilter);
        case 'points':
          return routeForBonus(isBonusEnabled);
        case 'privacy':
          return routeForPrivacy();
        case 'payment-methods':
          return routeForPaymentMethods();
        case 'purchase-overview':
          return routeForPurchaseOverview(
            params,
            preassignedFareProducts,
            customerProfile,
            purchaseSelectionBuilder,
            authenticationType,
          );
        case 'departures':
        case 'widget':
        case 'widgetdetails':
          return routeForDepartures(path, params);
        case 'widget/addFavoriteDeparture':
          return routeForWidgetAddFavoriteDeparture();
        case 'trip-search':
          if (!tripSearchLocationsRef.current) return;
          return routeForTripSearch(tripSearchLocationsRef.current);
        case 'assistant': {
          const locations = tripSearchLocationsRef.current;
          if (!locations?.fromLocation || !locations.toLocation) return;
          return routeForTripSearch({
            ...locations,
            searchTime: parseParamsAsTripSearchTime(
              params.searchMode,
              params.searchTime,
            ),
            initialFilters: parseParamsAsTravelSearchFilters(params),
          });
        }
        default:
          return undefined;
      }
    },
  };
  return linkingOptions;
}

/**
 * `atb://profile`
 */
function routeForProfile(): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {routes: [{name: 'TabNav_ProfileStack'}]},
      },
    ],
  } as ResultState;
}

/**
 * `atb://ticketing`
 */
function routeForTicketing(): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_TicketingStack',
              state: {
                routes: [
                  {
                    name: 'Ticketing_RootScreen',
                    state: {
                      routes: [
                        {name: 'TicketTabNav_AvailableFareContractsTabScreen'},
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `atb://map?formFactor=scooter`
 */
function routeForMap(
  params: DeepLink['params'],
  enableFormFactorsInMapFilter: (
    formFactors: FormFactor[],
  ) => MapFilterType | undefined,
): ResultState | undefined {
  const formFactors = parseParamAsFormFactors(params.formFactor);
  const initialFilters = enableFormFactorsInMapFilter(formFactors);
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_MapStack',
              state: {
                routes: [
                  {
                    name: 'Map_RootScreen',
                    params: {initialFilters},
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `atb://privacy`
 */
function routeForPrivacy(): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_ProfileStack',
              state: {
                routes: [
                  {name: 'Profile_RootScreen'},
                  {
                    name: 'Profile_PrivacyScreen',
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `atb://payment-methods`
 */
function routeForPaymentMethods(): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_ProfileStack',
              params: {screen: 'Profile_PaymentMethodsScreen', initial: false},
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `atb://points`
 */
function routeForBonus(isBonusEnabled: boolean): ResultState | undefined {
  if (isBonusEnabled) {
    return {
      routes: [
        {
          name: 'Root_TabNavigatorStack',
          state: {
            routes: [
              {
                name: 'TabNav_ProfileStack',
                state: {
                  routes: [
                    {name: 'Profile_RootScreen'},
                    {
                      name: 'Profile_BonusScreen',
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    } as ResultState;
  }
}

/**
 * `atb://purchase-overview?type=period`
 */
function routeForPurchaseOverview(
  params: DeepLink['params'],
  preassignedFareProducts: PreassignedFareProduct[],
  customerProfile: CustomerProfile | undefined,
  purchaseSelectionBuilder: PurchaseSelectionEmptyBuilder,
  authenticationType: AuthenticationType,
): ResultState | undefined {
  if (params.type) {
    const isSellable = preassignedFareProducts.some(
      (product) =>
        params.type === product.type &&
        isProductSellableInApp(product, customerProfile),
    );
    if (isSellable) {
      const {selection} = purchaseSelectionBuilder.forType(params.type).build();
      if (
        !isLoggedInAuthenticationType(authenticationType) &&
        selection.fareProductTypeConfig.configuration.requiresLogin
      ) {
        return {
          routes: [
            {name: 'Root_TabNavigatorStack'},
            {name: 'Root_LoginRequiredForFareProductScreen', params: {}},
          ],
        } as ResultState;
      }
      return {
        routes: [
          {name: 'Root_TabNavigatorStack'},
          {
            name: 'Root_PurchaseOverviewScreen',
            params: {selection},
          },
        ],
      } as ResultState;
    }
  }
}

/**
 * `atb://widget/addFavoriteDeparture`
 */
function routeForWidgetAddFavoriteDeparture(): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_DashboardStack',
              state: {
                routes: [
                  {name: 'Dashboard_RootScreen', index: 0},
                  {
                    name: 'Dashboard_NearbyStopPlacesScreen',
                    params: {mode: 'Favourite'},
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `atb://trip-search?fromLat=63.4326&fromLon=10.3951&toId=NSR:StopPlace:59872`
 * `https://{APP_LINK_HOST}/assistant?fromLat=...&fromLon=...&toId=...&searchMode=departBy&searchTime=...&filter=bus,rail&walkSpeed=1.3&transferSlack=120`
 */
function routeForTripSearch(
  params: TripSearchScreenParams,
): ResultState | undefined {
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_DashboardStack',
              state: {
                routes: [
                  {name: 'Dashboard_RootScreen', index: 0},
                  {
                    name: 'Dashboard_TripSearchScreen',
                    params,
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}

/**
 * `https://{APP_LINK_HOST}/departures/{stopId}?quay=...&searchTime=...`
 * `atb://departures?stopId=...&quayId=...`
 * `atb://widget?stopId=...&quayId=...`
 * `atb://widgetdetails?...&serviceJourneyId=...&serviceDate=...`
 */
function routeForDepartures(
  path: string,
  params: DeepLink['params'],
  searchTime?: DepartureSearchTime,
): ResultState | undefined {
  const destination: PartialRoute<any>[] = [
    {
      name: 'Departures_NearbyStopPlacesScreen',
    },
    {
      name: 'Departures_PlaceScreen',
      params: {
        place: {id: params.stopId},
        selectedQuayId: params.quayId,
        showOnlyFavoritesByDefault: path !== 'departures',
        initialSearchTime: searchTime,
        mode: 'Departure',
      },
    },
  ];

  if (path === 'widgetdetails') {
    const item: ServiceJourneyDeparture = {
      serviceJourneyId: params.serviceJourneyId as string,
      serviceDate: params.serviceDate as string,
      fromStopPosition: parseParamAsInt(params.fromStopPosition) || 0,
      toStopPosition: parseParamAsInt(params.toStopPosition),
    };
    destination.push({
      name: 'Departures_DepartureDetailsScreen',
      params: {
        activeItemIndex: 0,
        items: [item],
      },
    });
  }

  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_DeparturesStack',
              state: {
                routes: destination as PartialRoute<Route<string>>[],
              },
            },
          ],
        },
      },
    ],
  };
}

/**
 * `https://{APP_LINK_HOST}/departures/details/{serviceJourneyId}?date=...&fromStopPosition=...&toStopPosition=...`
 */
function routeForDepartureDetails(
  serviceJourneyId: string,
  params: DeepLink['params'],
): ResultState | undefined {
  if (!params.date) return;
  const item: ServiceJourneyDeparture = {
    serviceJourneyId,
    serviceDate: params.date,
    fromStopPosition: parseParamAsInt(params.fromStopPosition) || 0,
    toStopPosition: parseParamAsInt(params.toStopPosition),
  };
  return {
    routes: [
      {
        name: 'Root_TabNavigatorStack',
        state: {
          routes: [
            {
              name: 'TabNav_DeparturesStack',
              state: {
                routes: [
                  {name: 'Departures_NearbyStopPlacesScreen'},
                  {
                    name: 'Departures_DepartureDetailsScreen',
                    params: {activeItemIndex: 0, items: [item]},
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  } as ResultState;
}
