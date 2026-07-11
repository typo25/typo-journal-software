export type PresetId = 'strict' | 'moderate' | 'just_flag';

export interface Preset {
  id: PresetId;
  title: string;
  description: string;
  categories: string[];
}

export const PRESETS: Preset[] = [
  {
    id: 'strict',
    title: 'Strict',
    description:
      'Flag everything in our default list, including contested items like seed oils. Best if you want the widest net.',
    categories: [
      'synthetic_dye',
      'seed_oil',
      'hfcs',
      'artificial_sweetener',
      'preservative',
      'trans_fat',
    ],
  },
  {
    id: 'moderate',
    title: 'Moderate',
    description:
      'Flag the items with the strongest evidence behind them — dyes, HFCS, sweeteners, preservatives, and trans fats. Leaves out contested items like seed oils.',
    categories: ['synthetic_dye', 'hfcs', 'artificial_sweetener', 'preservative', 'trans_fat'],
  },
  {
    id: 'just_flag',
    title: 'Just flag, don’t hide',
    description:
      'The lightest touch: only the clearest-cut concerns, trans fats and HFCS. Everything else stays informational until you turn it on.',
    categories: ['trans_fat', 'hfcs'],
  },
];
