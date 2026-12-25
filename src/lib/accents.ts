/** The accent colours a signed-in user can pick. The first is the default. */
export const ACCENTS = [
  'blue',
  'violet',
  'pink',
  'red',
  'ember',
  'yellow',
  'green',
  'teal',
] as const;

export type Accent = (typeof ACCENTS)[number];
