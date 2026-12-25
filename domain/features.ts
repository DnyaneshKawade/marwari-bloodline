/** Parts of the site that admin can turn on and off, with what admin reads about each. */
export const FEATURES = {
  levels: { name: 'Levels and badges', says: 'Members see their level on their page, on the home and in Settings.' },
} as const
export type Feature = keyof typeof FEATURES
export const isFeature = (x: string): x is Feature => Object.hasOwn(FEATURES, x)
