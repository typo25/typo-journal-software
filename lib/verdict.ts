import { lookupIngredient, type IngredientEntry } from '@/lib/ingredients';
import type { Verdict } from '@/lib/theme';

export type IngredientTag = 'avoid_list' | 'watch' | 'fyi' | 'clean';

export interface TaggedIngredient {
  rawName: string;
  matched: IngredientEntry | null;
  tag: IngredientTag;
}

export interface NutritionFacts {
  servingSize?: string | null;
  calories?: number | null;
  addedSugarG?: number | null;
  addedSugarPctDV?: number | null;
  sodiumMg?: number | null;
  sodiumPctDV?: number | null;
  totalSugarG?: number | null;
}

export interface ScanVerdict {
  verdict: Verdict;
  reasoning: string;
  fairNote: string;
  taggedIngredients: TaggedIngredient[];
}

const ULTRA_PROCESSED_MARKERS = ['maltodextrin', 'modified corn starch', 'modified food starch'];

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

function isInAvoidSet(entry: IngredientEntry | null, rawName: string, avoidTerms: Set<string>): boolean {
  const raw = normalize(rawName);
  if (avoidTerms.has(raw)) return true;
  if (!entry) return false;
  if (avoidTerms.has(normalize(entry.name))) return true;
  return entry.aliases.some((a) => avoidTerms.has(normalize(a)));
}

export function tagIngredients(rawNames: string[], avoidTerms: Set<string>): TaggedIngredient[] {
  return rawNames.map((rawName) => {
    const matched = lookupIngredient(rawName);

    if (isInAvoidSet(matched, rawName, avoidTerms)) {
      return { rawName, matched, tag: 'avoid_list' as const };
    }
    if (!matched) {
      return { rawName, matched: null, tag: 'fyi' as const };
    }
    if (matched.default_tier === 'watch') return { rawName, matched, tag: 'watch' as const };
    if (matched.default_tier === 'clean') return { rawName, matched, tag: 'clean' as const };
    if (matched.default_tier === 'avoid_eligible') {
      // in the database's avoid-eligible pool but not on this user's personal list
      return { rawName, matched, tag: 'fyi' as const };
    }
    return { rawName, matched, tag: 'fyi' as const };
  });
}

function hasNutritionConcern(nutrition: NutritionFacts | null): string | null {
  if (!nutrition) return null;
  if (nutrition.addedSugarPctDV != null && nutrition.addedSugarPctDV >= 20) {
    return `added sugar at ${nutrition.addedSugarPctDV}% of daily value per serving`;
  }
  if (nutrition.sodiumPctDV != null && nutrition.sodiumPctDV >= 20) {
    return `sodium at ${nutrition.sodiumPctDV}% of daily value per serving`;
  }
  return null;
}

function primaryUltraProcessedMarker(rawNames: string[]): string | null {
  const firstThree = rawNames.slice(0, 3).map(normalize);
  for (const marker of ULTRA_PROCESSED_MARKERS) {
    if (firstThree.some((n) => n.includes(marker))) {
      return marker;
    }
  }
  return null;
}

function toTitle(name: string): string {
  return name
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export function computeVerdict(
  rawNames: string[],
  nutrition: NutritionFacts | null,
  avoidTerms: Set<string>
): ScanVerdict {
  const tagged = tagIngredients(rawNames, avoidTerms);
  const avoided = tagged.filter((t) => t.tag === 'avoid_list');
  const watched = tagged.filter((t) => t.tag === 'watch');
  const clean = tagged.filter((t) => t.tag === 'clean');

  const nutritionConcern = hasNutritionConcern(nutrition);
  const primaryMarker = primaryUltraProcessedMarker(rawNames);
  const multipleWatchFlags = watched.length >= 3;

  let verdict: Verdict;
  if (avoided.length > 0) {
    verdict = 'avoid';
  } else if (nutritionConcern || primaryMarker || multipleWatchFlags) {
    verdict = 'caution';
  } else {
    verdict = 'good';
  }

  const reasoning = buildReasoning(verdict, avoided, watched, nutritionConcern, primaryMarker);
  const fairNote = buildFairNote(verdict, clean, tagged, nutrition);

  return { verdict, reasoning, fairNote, taggedIngredients: tagged };
}

function buildReasoning(
  verdict: Verdict,
  avoided: TaggedIngredient[],
  watched: TaggedIngredient[],
  nutritionConcern: string | null,
  primaryMarker: string | null
): string {
  if (verdict === 'avoid') {
    const names = avoided.slice(0, 3).map((t) => toTitle(t.matched?.name ?? t.rawName));
    const nameList = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    const extra = avoided.length > names.length ? `, plus ${avoided.length - names.length} more` : '';
    const first = avoided[0];
    const why = first.matched?.concern_summary ?? 'It\'s on your personal avoid-list.';
    return `Skip this one: ${nameList}${extra} ${avoided.length === 1 ? 'is' : 'are'} on your avoid-list. ${why} Even one match is enough to flag it here, regardless of anything else about the product.`;
  }

  if (verdict === 'caution') {
    const bits: string[] = [];
    if (nutritionConcern) bits.push(nutritionConcern);
    if (primaryMarker) bits.push(`${toTitle(primaryMarker)} showing up early in the ingredient list, a sign of heavier processing`);
    if (watched.length > 0 && bits.length === 0) {
      const names = watched.slice(0, 2).map((t) => toTitle(t.matched?.name ?? t.rawName));
      bits.push(`a few processed ingredients worth knowing about, including ${names.join(' and ')}`);
    }
    const detail = bits.join(', and ');
    return `Nothing on your avoid-list here, but ${detail}. It's not a red flag, just worth knowing before you make it a daily habit.`;
  }

  return `Nothing on your avoid-list, and no major nutrition red flags in what was readable from the label. A straightforwardly solid pick based on what's here.`;
}

function buildFairNote(
  verdict: Verdict,
  clean: TaggedIngredient[],
  tagged: TaggedIngredient[],
  nutrition: NutritionFacts | null
): string {
  if (verdict === 'good') {
    if (clean.length > 0) {
      const name = toTitle(clean[0].matched?.name ?? clean[0].rawName);
      return `To be fair, ${name} and the rest of the list read clean, nothing here is trying to hide anything.`;
    }
    return 'To be fair, there\'s nothing hidden or vague on this label, it reads like a short, honest ingredient list.';
  }

  if (clean.length > 0) {
    const name = toTitle(clean[0].matched?.name ?? clean[0].rawName);
    return `To be fair, ${name} is a genuinely clean ingredient here, this isn't a product that gets everything wrong.`;
  }
  if (nutrition?.calories != null && verdict === 'caution') {
    return `To be fair, the calorie count is clearly labeled and nothing about the serving size looks deceptive.`;
  }
  if (tagged.length <= 5) {
    return 'To be fair, this is a short ingredient list, there\'s less room for things to hide in it.';
  }
  return 'To be fair, at least the label is fully readable and nothing here is being obscured by vague catch-all terms.';
}
