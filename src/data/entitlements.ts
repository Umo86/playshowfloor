// The review build only provides offline Free access. Entitlements never come from saves.
const free = {
  organiser: true,
  customStaff: false,
  fast: true,
  skip: true,
  extraModes: false,
  otherVenues: false,
  moreTypes: false,
  furtherEditions: false,
  contracts: false,
  unlimitedSaves: false,
  hall: false,
  liveShow: false,
} as const;
export type Feature = keyof typeof free;
export const can = (feature: Feature): boolean => free[feature];
export const saveSlots = (count: number) =>
  Array.from(
    { length: can("unlimitedSaves") ? count + 1 : 1 },
    (_, i) => i + 1,
  );
export const showTypes = [0, 3];
export const starterVenues = [0, 1, 2];
export const review = { seconds: 40, fast: 4, startingCash: 500000 };
