import {getFilterWhichAlsoHidesSelectedFeature} from '@atb-as/mapbox-shared';

type FilterExpression = ReturnType<
  typeof getFilterWhichAlsoHidesSelectedFeature
>;

/**
 * Extends a layer filter with a condition that only shows features with an id
 * in visibleIds. If visibleIds is undefined, the filter is returned unchanged.
 *
 * @param filter - existing filter, must be an array with 'all' as the first element
 * @param visibleIds - ids (from properties) of the features to show
 */
export const getFilterWhichOnlyShowsVisibleIds = (
  filter: FilterExpression,
  visibleIds: string[] | undefined,
): FilterExpression =>
  visibleIds
    ? [...filter, ['in', ['get', 'id'], ['literal', visibleIds]]]
    : filter;
