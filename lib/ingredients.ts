import ingredientDb from '@/data/ingredients.json';

export type Confidence = 'high' | 'moderate' | 'low' | 'contested';
export type DefaultTier = 'avoid_eligible' | 'watch' | 'fyi' | 'clean';

export interface IngredientEntry {
  name: string;
  aliases: string[];
  category: string;
  concern_summary: string;
  evidence_source: string;
  confidence: Confidence;
  default_tier: DefaultTier;
}

const DB = ingredientDb as IngredientEntry[];

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

let lookupIndex: Map<string, IngredientEntry> | null = null;

function buildIndex(): Map<string, IngredientEntry> {
  if (lookupIndex) return lookupIndex;
  const idx = new Map<string, IngredientEntry>();
  for (const entry of DB) {
    idx.set(normalize(entry.name), entry);
    for (const alias of entry.aliases) {
      idx.set(normalize(alias), entry);
    }
  }
  lookupIndex = idx;
  return idx;
}

/** Exact or substring match of a scanned ingredient string against the risk database. */
export function lookupIngredient(rawName: string): IngredientEntry | null {
  const idx = buildIndex();
  const norm = normalize(rawName);

  const exact = idx.get(norm);
  if (exact) return exact;

  // substring match: scanned text often contains extra qualifiers, e.g.
  // "red 40 (allura red ac)" or "contains soy lecithin"
  for (const [key, entry] of idx) {
    if (norm.includes(key) || key.includes(norm)) {
      if (key.length >= 4) return entry;
    }
  }
  return null;
}

export function avoidEligibleIngredients(): IngredientEntry[] {
  return DB.filter((i) => i.default_tier === 'avoid_eligible');
}

export function categoriesInDb(): string[] {
  return Array.from(new Set(avoidEligibleIngredients().map((i) => i.category)));
}

export const CATEGORY_LABELS: Record<string, string> = {
  synthetic_dye: 'Synthetic Dyes',
  seed_oil: 'Seed Oils',
  hfcs: 'High-Fructose Corn Syrup',
  artificial_sweetener: 'Artificial Sweeteners',
  preservative: 'Preservatives',
  trans_fat: 'Trans Fats',
  custom: 'Custom',
};

export const CATEGORY_NOTES: Record<string, string> = {
  seed_oil:
    'Seed oil harm is contested nutrition science, not settled fact. Some research flags the omega-6 ratio; other research finds no meaningful effect. Included here so you can decide for yourself.',
};
