import {getServiceJourneyIdToFollow} from '../utils';

const now = new Date('2026-12-16T12:00:00Z').getTime();

const minutesFromNow = (minutes: number) =>
  new Date(now + minutes * 60 * 1000).toISOString();

const leg = (id: string | undefined, start: number, end: number) => ({
  expectedStartTime: minutesFromNow(start),
  expectedEndTime: minutesFromNow(end),
  serviceJourney: id ? ({id} as any) : undefined,
});

describe('getServiceJourneyIdToFollow', () => {
  it('follows the only live leg', () => {
    expect(getServiceJourneyIdToFollow([leg('a', 5, 20)], ['a'], now)).toBe(
      'a',
    );
  });

  it('follows the next live leg to board while riding an earlier one', () => {
    const legs = [leg('a', -10, 5), leg(undefined, 5, 8), leg('b', 8, 30)];
    expect(getServiceJourneyIdToFollow(legs, ['a', 'b'], now)).toBe('b');
  });

  it('follows the first live leg when no leg has started', () => {
    const legs = [leg('a', 5, 15), leg('b', 20, 30)];
    expect(getServiceJourneyIdToFollow(legs, ['b', 'a'], now)).toBe('a');
  });

  it('skips legs without a live vehicle', () => {
    const legs = [leg('a', 5, 15), leg('b', 20, 30)];
    expect(getServiceJourneyIdToFollow(legs, ['b'], now)).toBe('b');
  });

  it('follows the leg in progress once every live leg has started', () => {
    const legs = [leg('a', -30, -10), leg('b', -5, 10)];
    expect(getServiceJourneyIdToFollow(legs, ['a', 'b'], now)).toBe('b');
  });

  it('falls back to the first live leg when every live leg has ended', () => {
    const legs = [leg('a', -30, -20), leg('b', -15, -5)];
    expect(getServiceJourneyIdToFollow(legs, ['a', 'b'], now)).toBe('a');
  });

  it('follows nothing without live vehicles', () => {
    expect(
      getServiceJourneyIdToFollow([leg('a', 5, 20)], [], now),
    ).toBeUndefined();
  });
});
