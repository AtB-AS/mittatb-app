import {Position} from 'geojson';
import {
  getMidpointAlongLine,
  getWalkTransferPositions,
  MapLine,
} from '../utils';

jest.mock('@atb/screen-components/travel-details-screens', () => ({
  isLineFlexibleTransport: jest.fn(),
}));

const line = (
  coordinates: Position[],
  travelType: MapLine['travelType'] = 'bus',
  faded = false,
): MapLine => ({
  type: 'Feature',
  properties: {},
  travelType,
  faded,
  geometry: {type: 'LineString', coordinates},
});

const expectPositionCloseTo = (actual: Position, expected: Position) => {
  expect(actual[0]).toBeCloseTo(expected[0], 6);
  expect(actual[1]).toBeCloseTo(expected[1], 6);
};

describe('getMidpointAlongLine', () => {
  it('uses the middle of a straight line', () => {
    const midpoint = getMidpointAlongLine(
      line([
        [10, 0],
        [10, 0.002],
      ]),
    );
    expectPositionCloseTo(midpoint, [10, 0.001]);
  });

  it('measures along a bent line, not straight between the ends', () => {
    // The first segment is three times as long as the second, so the
    // midpoint is two thirds into the first segment.
    const midpoint = getMidpointAlongLine(
      line([
        [0, 0],
        [0, 0.003],
        [0.001, 0.003],
      ]),
    );
    expectPositionCloseTo(midpoint, [0, 0.002]);
  });

  it('uses the only position of a single-point line', () => {
    expect(getMidpointAlongLine(line([[10, 63]]))).toEqual([10, 63]);
  });

  it('uses the first position when all positions are the same', () => {
    expect(
      getMidpointAlongLine(
        line([
          [10, 63],
          [10, 63],
        ]),
      ),
    ).toEqual([10, 63]);
  });
});

describe('getWalkTransferPositions', () => {
  it('uses the midpoint of a walk between two transit lines', () => {
    const positions = getWalkTransferPositions([
      line([
        [10, 0],
        [10, 0.001],
      ]),
      line(
        [
          [10, 0.001],
          [10, 0.003],
        ],
        'foot',
      ),
      line([
        [10, 0.003],
        [10, 0.004],
      ]),
    ]);

    expect(positions).toHaveLength(1);
    expectPositionCloseTo(positions[0], [10, 0.002]);
  });

  it('ignores walks at the start and end of the trip', () => {
    const positions = getWalkTransferPositions([
      line(
        [
          [10, 0],
          [10, 0.001],
        ],
        'foot',
      ),
      line([
        [10, 0.001],
        [10, 0.002],
      ]),
      line(
        [
          [10, 0.002],
          [10, 0.003],
        ],
        'foot',
      ),
    ]);

    expect(positions).toEqual([]);
  });

  it('ignores transfers without a walk', () => {
    const positions = getWalkTransferPositions([
      line([
        [10, 0],
        [10, 0.001],
      ]),
      line([
        [10, 0.001],
        [10, 0.002],
      ]),
    ]);

    expect(positions).toEqual([]);
  });

  it('ignores faded lines before the trip', () => {
    const positions = getWalkTransferPositions([
      line(
        [
          [10, 0],
          [10, 0.001],
        ],
        'bus',
        true,
      ),
      line(
        [
          [10, 0.001],
          [10, 0.002],
        ],
        'foot',
      ),
      line([
        [10, 0.002],
        [10, 0.003],
      ]),
    ]);

    expect(positions).toEqual([]);
  });

  it('returns one position per walking transfer', () => {
    const positions = getWalkTransferPositions([
      line([
        [10, 0],
        [10, 0.001],
      ]),
      line(
        [
          [10, 0.001],
          [10, 0.002],
        ],
        'foot',
      ),
      line([
        [10, 0.002],
        [10, 0.003],
      ]),
      line(
        [
          [10, 0.003],
          [10, 0.004],
        ],
        'foot',
      ),
      line([
        [10, 0.004],
        [10, 0.005],
      ]),
    ]);

    expect(positions).toHaveLength(2);
    expectPositionCloseTo(positions[0], [10, 0.0015]);
    expectPositionCloseTo(positions[1], [10, 0.0035]);
  });
});
