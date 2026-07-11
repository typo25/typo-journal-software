import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing, verdictColor, verdictBg, verdictLabel, type Verdict } from '@/lib/theme';

const ICONS: Record<Verdict, keyof typeof Ionicons.glyphMap> = {
  avoid: 'close-circle',
  caution: 'alert-circle',
  good: 'checkmark-circle',
};

export function VerdictBadge({ verdict, size = 'large' }: { verdict: Verdict; size?: 'large' | 'small' }) {
  const color = verdictColor(verdict);
  const bg = verdictBg(verdict);
  const isLarge = size === 'large';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bg, borderColor: color },
        isLarge ? styles.badgeLarge : styles.badgeSmall,
      ]}
    >
      <Ionicons name={ICONS[verdict]} size={isLarge ? 22 : 14} color={color} />
      <Text style={[styles.text, { color }, isLarge ? styles.textLarge : styles.textSmall]}>
        {verdictLabel(verdict)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    gap: spacing.xs,
  },
  badgeLarge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  badgeSmall: {
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
  },
  text: {
    fontFamily: fonts.displayBold,
  },
  textLarge: {
    fontSize: 20,
    letterSpacing: -0.3,
  },
  textSmall: {
    fontSize: 12,
  },
});
