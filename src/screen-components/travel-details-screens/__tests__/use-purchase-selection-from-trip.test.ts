import {createElement, type ReactNode} from 'react';
import {renderHook, waitFor} from '@testing-library/react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {getDefinedStopPlaceDistance} from '@atb/api/bff/stop-places';
import type {TripPattern} from '@atb/api/types/trips';
import {
  Mode,
  TransportSubmode,
} from '@atb/api/types/generated/journey_planner_v3_types';
import {usePurchaseSelectionFromTrip} from '../use-purchase-selection-from-trip';

const FROM_ID = 'NSR:StopPlace:1';
const TO_ID = 'NSR:StopPlace:2';

let mockToggles = {
  isFromTravelSearchToTicketEnabled: true,
  isFromTravelSearchToTicketBoatEnabled: true,
  isHarborDistancesApiEnabled: true,
};

jest.mock('@atb/api/bff/stop-places', () => ({
  getDefinedStopPlaceDistance: jest.fn(),
}));
jest.mock('@atb/modules/feature-toggles', () => ({
  useFeatureTogglesContext: () => mockToggles,
}));
jest.mock('@atb/modules/remote-config', () => ({
  useRemoteConfigContext: () => ({enable_ticketing: true}),
}));
jest.mock('@atb/modules/configuration', () => ({
  useFirestoreConfigurationContext: () => ({
    fareProductTypeConfigs: [{type: 'single'}, {type: 'boat-single'}],
    fareZones: [{id: 'zone-1'}],
  }),
}));
jest.mock('@atb/modules/harbors', () => ({
  useHarbors: () => ({
    data: [{id: 'NSR:StopPlace:1'}, {id: 'NSR:StopPlace:2'}],
  }),
}));
jest.mock('@atb/modules/operator-config', () => ({
  hasLegsWeCantSellTicketsFor: (
    {legs}: {legs: {mode: string; transportSubmode?: string}[]},
    validModes: string[],
  ) =>
    legs.some(
      (leg) =>
        leg.mode !== 'foot' && !validModes.includes(leg.transportSubmode ?? ''),
    ),
}));
jest.mock('@atb/modules/purchase-selection', () => ({
  usePurchaseSelectionBuilder: () => ({
    forType: (type: string) => {
      const selection: Record<string, unknown> = {type};
      const builder: Record<string, unknown> = {build: () => ({selection})};
      [
        'fromZone',
        'toZone',
        'fromStopPlace',
        'toStopPlace',
        'legs',
        'date',
      ].forEach((field) => {
        builder[field] = (value: unknown) => {
          selection[field] = value;
          return builder;
        };
      });
      return builder;
    },
  }),
}));

const mockGetDistance = jest.mocked(getDefinedStopPlaceDistance);

const makeLeg = (
  submode: TransportSubmode,
  {hasDatedServiceJourney = false, fromId = FROM_ID, toId = TO_ID} = {},
) => ({
  mode: submode === TransportSubmode.LocalBus ? Mode.Bus : Mode.Water,
  transportSubmode: submode,
  datedServiceJourney: hasDatedServiceJourney ? {id: 'dsj-1'} : undefined,
  aimedStartTime: '2030-01-01T10:00:00Z',
  expectedStartTime: '2030-01-01T10:00:00Z',
  expectedEndTime: '2030-01-01T11:00:00Z',
  fromPlace: {quay: {stopPlace: {id: fromId}, tariffZones: [{id: 'zone-1'}]}},
  toPlace: {quay: {stopPlace: {id: toId}, tariffZones: [{id: 'zone-1'}]}},
});

const footLeg = {
  ...makeLeg(TransportSubmode.LocalBus, {
    fromId: 'NSR:StopPlace:8',
    toId: 'NSR:StopPlace:9',
  }),
  mode: Mode.Foot,
  transportSubmode: undefined,
  expectedEndTime: '2030-01-01T10:00:00Z',
};

const makeTrip = (...legs: object[]) => ({legs}) as unknown as TripPattern;

let queryClient: QueryClient;

const render = (tripPattern: TripPattern) =>
  renderHook(() => usePurchaseSelectionFromTrip(tripPattern), {
    wrapper: ({children}: {children: ReactNode}) =>
      createElement(QueryClientProvider, {client: queryClient}, children),
  });

const waitForQueryStatus = (status: 'success' | 'error') =>
  waitFor(() =>
    expect(queryClient.getQueryCache().getAll()[0]?.state.status).toBe(status),
  );

describe('usePurchaseSelectionFromTrip', () => {
  beforeEach(() => {
    mockGetDistance.mockReset();
    mockToggles = {
      isFromTravelSearchToTicketEnabled: true,
      isFromTravelSearchToTicketBoatEnabled: true,
      isHarborDistancesApiEnabled: true,
    };
    queryClient = new QueryClient({
      defaultOptions: {queries: {retry: false}},
    });
  });
  afterEach(() => queryClient.clear());

  describe.each([
    {path: 'express boat booking', hasDatedServiceJourney: true},
    {path: 'boat', hasDatedServiceJourney: false},
  ])('$path trip', ({hasDatedServiceJourney}) => {
    const boatLeg = makeLeg(TransportSubmode.HighSpeedPassengerService, {
      hasDatedServiceJourney,
    });
    const trip = makeTrip(boatLeg);
    const expectedSelection = expect.objectContaining({
      type: 'boat-single',
      fromStopPlace: {id: FROM_ID},
      toStopPlace: {id: TO_ID},
      // Only the express boat booking path sets legs
      ...(hasDatedServiceJourney && {legs: [boatLeg]}),
    });

    it('returns a selection when the distance is defined', async () => {
      mockGetDistance.mockResolvedValue({isDefined: true, distance: 40});
      const {result} = render(trip);

      await waitFor(() => expect(result.current).toEqual(expectedSelection));
      expect('legs' in result.current!).toBe(hasDatedServiceJourney);
    });

    it('checks the first and last non-free stop places', async () => {
      mockGetDistance.mockResolvedValue({isDefined: true});
      const {result} = render(makeTrip(footLeg, boatLeg));

      await waitFor(() => expect(result.current).toBeDefined());
      expect(mockGetDistance).toHaveBeenCalledTimes(1);
      expect(mockGetDistance).toHaveBeenCalledWith(FROM_ID, TO_ID);
    });

    it('returns undefined when the distance is not defined', async () => {
      mockGetDistance.mockResolvedValue({isDefined: false});
      const {result} = render(trip);

      await waitForQueryStatus('success');
      expect(result.current).toBeUndefined();
    });

    it('returns undefined while loading', () => {
      mockGetDistance.mockReturnValue(new Promise(() => {}));
      const {result} = render(trip);

      expect(mockGetDistance).toHaveBeenCalledTimes(1);
      expect(result.current).toBeUndefined();
    });

    it('returns undefined on error', async () => {
      mockGetDistance.mockRejectedValue(new Error('500'));
      const {result} = render(trip);

      await waitForQueryStatus('error');
      expect(result.current).toBeUndefined();
    });

    it('returns a selection without fetching when the distances toggle is off', () => {
      mockToggles.isHarborDistancesApiEnabled = false;
      const {result} = render(trip);

      expect(result.current).toEqual(expectedSelection);
      expect(mockGetDistance).not.toHaveBeenCalled();
    });

    it('does not fetch when the boat toggle is off', () => {
      mockToggles.isFromTravelSearchToTicketBoatEnabled = false;
      const {result} = render(trip);

      expect(result.current).toBeUndefined();
      expect(mockGetDistance).not.toHaveBeenCalled();
    });

    describe('with transfers', () => {
      const legs = [
        makeLeg(TransportSubmode.HighSpeedPassengerService, {
          hasDatedServiceJourney,
          toId: 'NSR:StopPlace:3',
        }),
        makeLeg(TransportSubmode.HighSpeedPassengerService, {
          hasDatedServiceJourney,
          fromId: 'NSR:StopPlace:3',
        }),
      ];

      it('returns a selection when the distance for the whole trip is defined', async () => {
        mockGetDistance.mockResolvedValue({isDefined: true, distance: 40});
        const {result} = render(makeTrip(...legs));

        await waitFor(() =>
          expect(result.current).toEqual(
            expect.objectContaining({
              fromStopPlace: {id: FROM_ID},
              toStopPlace: {id: TO_ID},
              ...(hasDatedServiceJourney && {legs}),
            }),
          ),
        );
        expect(mockGetDistance).toHaveBeenCalledTimes(1);
        expect(mockGetDistance).toHaveBeenCalledWith(FROM_ID, TO_ID);
      });

      it('returns undefined when the distance is not defined', async () => {
        mockGetDistance.mockResolvedValue({isDefined: false});
        const {result} = render(makeTrip(...legs));

        await waitForQueryStatus('success');
        expect(result.current).toBeUndefined();
      });

      it('returns undefined without fetching when the distances toggle is off', () => {
        mockToggles.isHarborDistancesApiEnabled = false;
        const {result} = render(makeTrip(...legs));

        expect(result.current).toBeUndefined();
        expect(mockGetDistance).not.toHaveBeenCalled();
      });
    });

    it('returns undefined without fetching for bus + boat trips', () => {
      const {result} = render(
        makeTrip(makeLeg(TransportSubmode.LocalBus), boatLeg),
      );

      expect(result.current).toBeUndefined();
      expect(mockGetDistance).not.toHaveBeenCalled();
    });
  });

  it.each([true, false])(
    'returns a selection without fetching for bus trips (distances toggle: %s)',
    (isHarborDistancesApiEnabled) => {
      mockToggles.isHarborDistancesApiEnabled = isHarborDistancesApiEnabled;
      const {result} = render(makeTrip(makeLeg(TransportSubmode.LocalBus)));

      expect(result.current).toEqual(expect.objectContaining({type: 'single'}));
      expect(mockGetDistance).not.toHaveBeenCalled();
    },
  );
});
