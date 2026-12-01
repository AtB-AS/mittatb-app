import {getSingleUserProfileRef} from '../get-single-user-profile-ref';

const ADULT = 'ATB:UserProfile:8ee842e3';
const CHILD = 'ATB:UserProfile:d3e4ec09';

describe('getSingleUserProfileRef', () => {
  it('returns the profile when there is a single travel right', () => {
    expect(getSingleUserProfileRef([{userProfileRef: CHILD}])).toBe(CHILD);
  });

  it('returns the profile when every travel right shares it', () => {
    expect(
      getSingleUserProfileRef([
        {userProfileRef: ADULT},
        {userProfileRef: ADULT},
      ]),
    ).toBe(ADULT);
  });

  it('returns undefined for mixed profiles, regardless of order', () => {
    expect(
      getSingleUserProfileRef([
        {userProfileRef: CHILD},
        {userProfileRef: ADULT},
      ]),
    ).toBeUndefined();
  });

  it('returns undefined when a travel right has no profile', () => {
    expect(
      getSingleUserProfileRef([{userProfileRef: CHILD}, {}]),
    ).toBeUndefined();
    expect(getSingleUserProfileRef([{}])).toBeUndefined();
  });

  it('returns undefined when there are no travel rights', () => {
    expect(getSingleUserProfileRef([])).toBeUndefined();
  });
});
