import type { Accent } from './accents.ts';

export const HEADWEAR = ['headband', 'cap', 'beanie', 'headphones', 'none'] as const;
export const EYES = ['classic', 'focused', 'sleepy', 'happy'] as const;
export const SHOES = ['accent', 'ink', 'white'] as const;

export type Character = {
  accent: Accent;
  headwear: (typeof HEADWEAR)[number];
  eyes: (typeof EYES)[number];
  glasses: boolean;
  wristbands: boolean;
  shoes: (typeof SHOES)[number];
};

export type Profile = Character & { name: string; username: string };

export const classic: Character = {
  accent: 'blue',
  headwear: 'headband',
  eyes: 'classic',
  glasses: false,
  wristbands: false,
  shoes: 'accent',
};
