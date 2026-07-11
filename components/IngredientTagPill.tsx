import { View, Text, StyleSheet } from 'react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import type { IngredientTag } from '@/lib/verdict';

const TAG_META: Record<IngredientTag, { label: string; color: string; bg: string }> = {
  avoid_list: { label: 'Avoid-list', color: colors.tagAvoid, bg: colors.avoidBg },
  watch: { label: 'Watch', color: colors.tagWatch, bg: colors.cautionBg },
  fyi: { label: 'FYI', color: colors.tagFyi, bg: colors.tagFyiBg },
  clean: { label: 'Clean', color: colors.tagClean, bg: colors.goodBg },
};

export function IngredientTagPill({ tag }: { tag: IngredientTag }) {
  const meta = TAG_META[tag];
  return (
    <View style={[styles.pill, { backgroundColor: meta.bg, borderColor: meta.color }]}>
      <Text style={[styles.label, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
