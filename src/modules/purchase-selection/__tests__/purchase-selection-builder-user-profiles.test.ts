import {createEmptyBuilder} from '../purchase-selection-builder';
import {
  TEST_INPUT,
  TEST_PRODUCT,
  TEST_SELECTION,
  TEST_SUPPLEMENT_PRODUCT,
  TEST_USER_PROFILE,
} from './test-utils';
import {PurchaseSelectionType} from '../types';
import {
  isSelectableSupplementProduct,
  isSelectableProfile,
  isWithinUserProfileMaxCount,
  isWithinMaxCountPerOrder,
} from '../utils';

describe('purchaseSelectionBuilder - userProfiles', () => {
  it('Should apply valid user profiles', () => {
    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(TEST_SELECTION)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
        {...TEST_USER_PROFILE, id: 'UP3', count: 1},
      ])
      .build().selection;

    expect(selection.userProfilesWithCount).toHaveLength(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP2')?.count,
    ).toBe(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP3')?.count,
    ).toBe(1);
  });

  it('Should not apply user profiles with zero count if no supplement products are selected', () => {
    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(TEST_SELECTION)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
        {...TEST_USER_PROFILE, id: 'UP3', count: 0},
        {...TEST_USER_PROFILE, id: 'UP4', count: 1},
        {...TEST_USER_PROFILE, id: 'UP5', count: 0},
      ])
      .build().selection;

    expect(selection.userProfilesWithCount).toHaveLength(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP2')?.count,
    ).toBe(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP4')?.count,
    ).toBe(1);
  });

  it('Should not apply user profiles where all has zero count', () => {
    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(TEST_SELECTION)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 0},
        {...TEST_USER_PROFILE, id: 'UP3', count: 0},
        {...TEST_USER_PROFILE, id: 'UP4', count: 0},
        {...TEST_USER_PROFILE, id: 'UP5', count: 0},
      ])
      .build().selection;

    expect(selection).toBe(TEST_SELECTION);
  });

  it('Should not apply user profiles where some is not in product limitations', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          userProfiles: [{userProfileRef: 'UP1'}, {userProfileRef: 'UP2'}],
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
        {...TEST_USER_PROFILE, id: 'UP3', count: 1},
      ])
      .build().selection;

    expect(selection).toBe(originalSelection);
  });

  it('Should apply user profiles when limitations.userProfiles include them (with maxCount)', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          userProfiles: [
            {userProfileRef: 'UP2', maxCount: 2},
            {userProfileRef: 'UP3', maxCount: 1},
          ],
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
        {...TEST_USER_PROFILE, id: 'UP3', count: 1},
      ])
      .build().selection;

    expect(selection.userProfilesWithCount).toHaveLength(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP2')?.count,
    ).toBe(2);
    expect(
      selection.userProfilesWithCount.find((u) => u.id === 'UP3')?.count,
    ).toBe(1);
  });

  it('Should not apply user profiles not listed in limitations.userProfiles (with maxCount)', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      userProfilesWithCount: [{...TEST_USER_PROFILE, id: 'UP2', count: 1}],
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          userProfiles: [{userProfileRef: 'UP2', maxCount: 1}],
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 1},
        {...TEST_USER_PROFILE, id: 'UP3', count: 1},
      ])
      .build().selection;

    expect(selection).toBe(originalSelection);
  });

  it('Should not apply user profiles when count exceeds maxCount', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      userProfilesWithCount: [{...TEST_USER_PROFILE, id: 'UP2', count: 1}],
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          userProfiles: [{userProfileRef: 'UP2', maxCount: 1}],
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {
          ...TEST_USER_PROFILE,
          id: 'UP2',
          count: 2,
        },
      ])
      .build().selection;

    expect(selection).toBe(originalSelection);
  });
});

describe('isSelectableSupplementProduct', () => {
  it('returns true if supplement product is allowed by limitations', () => {
    const selection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          supplementProductRefs: ['SP1', 'SP2'],
        },
      },
    };
    const supplementProduct = {...TEST_SUPPLEMENT_PRODUCT, id: 'SP1'};
    expect(
      isSelectableSupplementProduct(
        selection.preassignedFareProduct,
        supplementProduct,
      ),
    ).toBe(true);
  });

  it('returns false if supplement product is not allowed by limitations', () => {
    const selection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          supplementProductRefs: ['SP1', 'SP2'],
        },
      },
    };
    const supplementProduct = {...TEST_SUPPLEMENT_PRODUCT, id: 'SP3'};
    expect(
      isSelectableSupplementProduct(
        selection.preassignedFareProduct,
        supplementProduct,
      ),
    ).toBe(false);
  });

  it('returns false if supplementProductRefs is empty (no supplement products allowed)', () => {
    const selection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          supplementProductRefs: [],
        },
      },
    };
    const supplementProduct = {...TEST_SUPPLEMENT_PRODUCT, id: 'SP3'};
    expect(
      isSelectableSupplementProduct(
        selection.preassignedFareProduct,
        supplementProduct,
      ),
    ).toBe(false);
  });
});

it('Should not apply supplement products with zero count', () => {
  const selection = createEmptyBuilder(TEST_INPUT)
    .fromSelection(TEST_SELECTION)
    .supplementProducts([
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 0},
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP2', count: 3},
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP3', count: 0},
    ])
    .build().selection;

  expect(selection.supplementProductsWithCount).toHaveLength(1);
  expect(selection.supplementProductsWithCount[0].id).toBe('SP2');
  expect(selection.supplementProductsWithCount[0].count).toBe(3);
});

it('Should not apply any user profiles or supplement products if all have zero count', () => {
  const selection = createEmptyBuilder(TEST_INPUT)
    .fromSelection(TEST_SELECTION)
    .userProfiles([
      {...TEST_USER_PROFILE, id: 'UP2', count: 0},
      {...TEST_USER_PROFILE, id: 'UP3', count: 0},
    ])
    .supplementProducts([
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 0},
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP2', count: 0},
    ])
    .build().selection;

  expect(selection.userProfilesWithCount).toHaveLength(1);
  expect(selection.supplementProductsWithCount).toHaveLength(0);
  expect(selection).toStrictEqual(TEST_SELECTION);
});

it('Should apply both user profiles and supplement products with positive count', () => {
  const selection = createEmptyBuilder(TEST_INPUT)
    .fromSelection(TEST_SELECTION)
    .userProfiles([
      {...TEST_USER_PROFILE, id: 'UP2', count: 1},
      {...TEST_USER_PROFILE, id: 'UP3', count: 2},
    ])
    .supplementProducts([
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 2},
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP2', count: 1},
    ])
    .build().selection;

  expect(selection.userProfilesWithCount).toHaveLength(2);
  expect(selection.supplementProductsWithCount).toHaveLength(2);
});

it('Should apply zero count user profile with existing supplement product', () => {
  const selection = createEmptyBuilder(TEST_INPUT)
    .fromSelection(TEST_SELECTION)
    .supplementProducts([{...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 2}])
    .userProfiles([{...TEST_USER_PROFILE, id: 'UP2', count: 0}])
    .build().selection;

  expect(selection.userProfilesWithCount).toHaveLength(0);
  expect(selection.supplementProductsWithCount).toHaveLength(1);
  expect(selection.supplementProductsWithCount[0].id).toBe('SP1');
  expect(selection.supplementProductsWithCount[0].count).toBe(2);
});

it('Should apply zero count user profile with multiple supplement products', () => {
  const selection = createEmptyBuilder(TEST_INPUT)
    .fromSelection(TEST_SELECTION)
    .supplementProducts([
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 2},
      {...TEST_SUPPLEMENT_PRODUCT, id: 'SP2', count: 1},
    ])
    .userProfiles([{...TEST_USER_PROFILE, id: 'UP2', count: 0}])
    .build().selection;

  expect(selection.userProfilesWithCount).toHaveLength(0);
  expect(selection.supplementProductsWithCount).toHaveLength(2);
  expect(
    selection.supplementProductsWithCount.find((s) => s.id === 'SP1')?.count,
  ).toBe(2);
  expect(
    selection.supplementProductsWithCount.find((s) => s.id === 'SP2')?.count,
  ).toBe(1);
});

it('Should keep valid user profiles and drop supplement products not allowed by the product', () => {
  const productWithoutSupplements = {
    ...TEST_PRODUCT,
    limitations: {...TEST_PRODUCT.limitations, supplementProductRefs: []},
  };
  const input = {
    ...TEST_INPUT,
    preassignedFareProducts: [productWithoutSupplements],
  };

  const selection = createEmptyBuilder(input)
    .forType('single')
    .product(productWithoutSupplements)
    .userProfiles([{...TEST_USER_PROFILE, id: 'UP2', count: 2}])
    .supplementProducts([{...TEST_SUPPLEMENT_PRODUCT, id: 'SP1', count: 1}])
    .build().selection;

  expect(selection.userProfilesWithCount).toHaveLength(1);
  expect(selection.userProfilesWithCount[0].id).toBe('UP2');
  expect(selection.userProfilesWithCount[0].count).toBe(2);
  expect(selection.supplementProductsWithCount).toHaveLength(0);
});

describe('isWithinUserProfileMaxCount', () => {
  it('returns true when count is within maxCount', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: [{userProfileRef: 'UP1', maxCount: 3}],
      },
    };
    expect(
      isWithinUserProfileMaxCount(product, {...TEST_USER_PROFILE, count: 2}),
    ).toBe(true);
  });

  it('returns true when count equals maxCount', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: [{userProfileRef: 'UP1', maxCount: 2}],
      },
    };
    expect(
      isWithinUserProfileMaxCount(product, {...TEST_USER_PROFILE, count: 2}),
    ).toBe(true);
  });

  it('returns false when count exceeds maxCount', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: [{userProfileRef: 'UP1', maxCount: 1}],
      },
    };
    expect(
      isWithinUserProfileMaxCount(product, {...TEST_USER_PROFILE, count: 2}),
    ).toBe(false);
  });

  it('returns true when userProfiles limitations is undefined (no maxCount)', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: undefined,
      },
    };
    expect(
      isWithinUserProfileMaxCount(product, {...TEST_USER_PROFILE, count: 100}),
    ).toBe(true);
  });

  it('returns true when profile is not found in limitations (no maxCount applies)', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: [{userProfileRef: 'UP2', maxCount: 1}],
      },
    };
    expect(
      isWithinUserProfileMaxCount(product, {
        ...TEST_USER_PROFILE,
        id: 'UP1',
        count: 100,
      }),
    ).toBe(true);
  });
});

describe('isSelectableProfile with userProfileRefs', () => {
  it('returns true when profile id is in userProfileRefs', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: undefined,
        userProfileRefs: ['UP1', 'UP2'],
      },
    };
    expect(isSelectableProfile(product, TEST_USER_PROFILE)).toBe(true);
  });

  it('returns false when profile id is not in userProfileRefs', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        userProfiles: undefined,
        userProfileRefs: ['UP2', 'UP3'],
      },
    };
    expect(isSelectableProfile(product, TEST_USER_PROFILE)).toBe(false);
  });

  it('Should not apply user profiles where some are not in userProfileRefs', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          userProfiles: undefined,
          userProfileRefs: ['UP1', 'UP2'],
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
        {...TEST_USER_PROFILE, id: 'UP3', count: 1},
      ])
      .build().selection;

    expect(selection).toBe(originalSelection);
  });
});

describe('isSelectableSupplementProduct - undefined limitations', () => {
  it('returns true when supplementProductRefs is undefined', () => {
    const selection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          supplementProductRefs: undefined,
        },
      },
    };
    const supplementProduct = {...TEST_SUPPLEMENT_PRODUCT, id: 'SP99'};
    expect(
      isSelectableSupplementProduct(
        selection.preassignedFareProduct,
        supplementProduct,
      ),
    ).toBe(true);
  });
});

describe('isWithinMaxCountPerOrder', () => {
  it('returns true when maxCountPerOrder is undefined', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        maxCountPerOrder: undefined,
      },
    };
    expect(
      isWithinMaxCountPerOrder(product, [{...TEST_USER_PROFILE, count: 100}]),
    ).toBe(true);
  });

  it('returns true when total count is within maxCountPerOrder', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        maxCountPerOrder: 5,
      },
    };
    expect(
      isWithinMaxCountPerOrder(product, [
        {...TEST_USER_PROFILE, id: 'UP1', count: 2},
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
      ]),
    ).toBe(true);
  });

  it('returns true when total count equals maxCountPerOrder', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        maxCountPerOrder: 3,
      },
    };
    expect(
      isWithinMaxCountPerOrder(product, [
        {...TEST_USER_PROFILE, id: 'UP1', count: 2},
        {...TEST_USER_PROFILE, id: 'UP2', count: 1},
      ]),
    ).toBe(true);
  });

  it('returns false when total count exceeds maxCountPerOrder', () => {
    const product = {
      ...TEST_PRODUCT,
      limitations: {
        ...TEST_PRODUCT.limitations,
        maxCountPerOrder: 3,
      },
    };
    expect(
      isWithinMaxCountPerOrder(product, [
        {...TEST_USER_PROFILE, id: 'UP1', count: 2},
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
      ]),
    ).toBe(false);
  });
});

describe('purchaseSelectionBuilder - maxCountPerOrder', () => {
  it('Should not apply user profiles when total count exceeds maxCountPerOrder', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          maxCountPerOrder: 3,
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP1', count: 2},
        {...TEST_USER_PROFILE, id: 'UP2', count: 2},
      ])
      .build().selection;

    expect(selection).toBe(originalSelection);
  });

  it('Should apply user profiles when total count is within maxCountPerOrder', () => {
    const originalSelection: PurchaseSelectionType = {
      ...TEST_SELECTION,
      preassignedFareProduct: {
        ...TEST_PRODUCT,
        limitations: {
          ...TEST_PRODUCT.limitations,
          maxCountPerOrder: 5,
        },
      },
    };

    const selection = createEmptyBuilder(TEST_INPUT)
      .fromSelection(originalSelection)
      .userProfiles([
        {...TEST_USER_PROFILE, id: 'UP1', count: 2},
        {...TEST_USER_PROFILE, id: 'UP2', count: 3},
      ])
      .build().selection;

    expect(selection.userProfilesWithCount).toHaveLength(2);
  });
});
