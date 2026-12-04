/**
 * The user profile shared by every travel right, or undefined when they differ
 * (e.g. adult + child) or are missing. Used to filter benefits by profile, so a
 * mixed ticket shows every benefit for the product.
 */
export const getSingleUserProfileRef = (
  travelRights: {userProfileRef?: string}[],
): string | undefined => {
  const refs = new Set(travelRights.map((tr) => tr.userProfileRef));
  return refs.size === 1 ? [...refs][0] : undefined;
};
