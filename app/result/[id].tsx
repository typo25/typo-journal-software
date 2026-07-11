import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { VerdictBadge } from '@/components/VerdictBadge';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { IngredientTagPill } from '@/components/IngredientTagPill';
import { todayStr } from '@/lib/db';
import type { TaggedIngredient } from '@/lib/verdict';
import type { Verdict } from '@/lib/theme';

interface ScanRow {
  id: number;
  created_at: string;
  product_name: string;
  image_uri: string | null;
  verdict: Verdict;
  reasoning: string;
  fair_note: string;
  ingredients_json: string;
  calories: number | null;
  logged: number;
}

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const router = useRouter();
  const [scan, setScan] = useState<ScanRow | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [logging, setLogging] = useState(false);

  const load = useCallback(async () => {
    const row = await db.getFirstAsync<ScanRow>('SELECT * FROM scans WHERE id = ?', [Number(id)]);
    setScan(row);
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!scan) {
    return <View style={styles.root} />;
  }

  const parsed = JSON.parse(scan.ingredients_json) as {
    tagged: TaggedIngredient[];
    nutrition: { calories: number | null } | null;
  };

  const logThis = async () => {
    if (scan.logged) return;
    setLogging(true);
    await db.runAsync(
      `INSERT INTO diary_entries (date, type, scan_id, description, calories, weight, created_at)
       VALUES (?, 'scan', ?, ?, ?, NULL, ?)`,
      [todayStr(), scan.id, scan.product_name, scan.calories, new Date().toISOString()]
    );
    await db.runAsync('UPDATE scans SET logged = 1 WHERE id = ?', [scan.id]);
    setLogging(false);
    await load();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {scan.image_uri ? (
          <Image source={{ uri: scan.image_uri }} style={styles.thumb} />
        ) : null}

        <VerdictBadge verdict={scan.verdict} />
        <Text style={styles.productName}>{scan.product_name}</Text>

        <Card style={styles.calloutCard}>
          <Text style={styles.calloutLabel}>Why this verdict</Text>
          <Text style={styles.calloutText}>{scan.reasoning}</Text>
          <View style={styles.divider} />
          <Text style={styles.fairText}>{scan.fair_note}</Text>
        </Card>

        <Pressable style={styles.sectionHeader} onPress={() => setExpanded((e) => !e)}>
          <Text style={styles.sectionTitle}>
            Ingredients <Text style={styles.sectionCount}>({parsed.tagged.length})</Text>
          </Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
        </Pressable>

        {expanded && (
          <View style={{ gap: spacing.sm }}>
            {parsed.tagged.map((item, idx) => (
              <Card key={idx} style={styles.ingredientCard}>
                <View style={styles.ingredientRow}>
                  <Text style={styles.ingredientName}>{item.matched?.name ?? item.rawName}</Text>
                  <IngredientTagPill tag={item.tag} />
                </View>
                <Text style={styles.ingredientSummary}>
                  {item.matched?.concern_summary ?? 'No data available for this ingredient.'}
                </Text>
                {item.matched ? (
                  <Text style={styles.ingredientSource}>Source: {item.matched.evidence_source}</Text>
                ) : null}
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={scan.logged ? 'Logged to today' : 'Log this'}
          onPress={logThis}
          disabled={!!scan.logged}
          loading={logging}
          style={{ flex: 1 }}
        />
        <PrimaryButton
          label="Cleaner swaps"
          variant="secondary"
          onPress={() => Alert.alert('Coming soon', 'Cleaner swap suggestions are on the way.')}
          style={{ flex: 1 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  thumb: {
    width: '100%',
    height: 160,
    borderRadius: radii.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  productName: {
    fontFamily: fonts.displayBold,
    color: colors.textPrimary,
    fontSize: 28,
    letterSpacing: -0.5,
    marginTop: spacing.xs,
  },
  calloutCard: { marginTop: spacing.sm },
  calloutLabel: {
    fontFamily: fonts.bodySemiBold,
    color: colors.accent,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  calloutText: {
    fontFamily: fonts.body,
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
  },
  divider: { height: 1, backgroundColor: colors.hairline, marginVertical: spacing.md },
  fairText: {
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 18 },
  sectionCount: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 15 },
  ingredientCard: { gap: 4 },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  ingredientName: { fontFamily: fonts.bodySemiBold, color: colors.textPrimary, fontSize: 15, flexShrink: 1 },
  ingredientSummary: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  ingredientSource: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 11.5, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
});
