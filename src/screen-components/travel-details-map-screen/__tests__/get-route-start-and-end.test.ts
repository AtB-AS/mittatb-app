import {Position} from 'geojson';
import {getRouteStartAndEnd, MapLine} from '../utils';

jest.mock('@atb/screen-components/travel-details-screens', () => ({
  isLineFlexibleTransport: jest.fn(),
}));

const line = (coordinates: Position[], faded = false): MapLine => ({
  type: 'Feature',
  properties: {},
  faded,
  geometry: {type: 'LineString', coordinates},
});

describe('getRouteStartAndEnd', () => {
  it('uses the start of the first line and the end of the last line', () => {
    const result = getRouteStartAndEnd([
      line([
        [10, 63],
        [11, 64],
      ]),
      line([
        [11, 64],
        [12, 65],
        [13, 66],
      ]),
    ]);

    expect(result).toEqual({start: [10, 63], end: [13, 66]});
  });

  it('ignores faded lines before and after the route', () => {
    const result = getRouteStartAndEnd([
      line(
        [
          [9, 62],
          [10, 63],
        ],
        true,
      ),
      line([
        [10, 63],
        [11, 64],
      ]),
      line(
        [
          [11, 64],
          [12, 65],
        ],
        true,
      ),
    ]);

    expect(result).toEqual({start: [10, 63], end: [11, 64]});
  });

  it('uses the same position for start and end of a single-point line', () => {
    expect(getRouteStartAndEnd([line([[10, 63]])])).toEqual({
      start: [10, 63],
      end: [10, 63],
    });
  });

  it('returns nothing when all lines are faded', () => {
    const result = getRouteStartAndEnd([
      line(
        [
          [10, 63],
          [11, 64],
        ],
        true,
      ),
    ]);

    expect(result).toEqual({start: undefined, end: undefined});
  });

  it('returns nothing when there are no lines', () => {
    expect(getRouteStartAndEnd([])).toEqual({
      start: undefined,
      end: undefined,
    });
  });
});
