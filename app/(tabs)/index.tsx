import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing, verdictColor } from '@/lib/theme';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { todayStr } from '@/lib/db';
import type { Verdict } from '@/lib/theme';

interface DiaryRow {
  id: number;
  type: 'scan' | 'food' | 'weight';
  description: string;
  calories: number | null;
  weight: number | null;
  scan_id: number | null;
  created_at: string;
  verdict: Verdict | null;
}

export default function HomeScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [entries, setEntries] = useState<DiaryRow[]>([]);
  const [todaysWeight, setTodaysWeight] = useState<number | null>(null);

  const load = useCallback(async () => {
    const today = todayStr();
    const rows = await db.getAllAsync<DiaryRow>(
      `SELECT d.id, d.type, d.description, d.calories, d.weight, d.scan_id, d.created_at, s.verdict as verdict
       FROM diary_entries d
       LEFT JOIN scans s ON s.id = d.scan_id
       WHERE d.date = ?
       ORDER BY d.created_at DESC`,
      [today]
    );
    setEntries(rows);

    const weightRow = rows.find((r) => r.type === 'weight');
    setTodaysWeight(weightRow?.weight ?? null);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totalCalories = entries.reduce((sum, e) => sum + (e.calories ?? 0), 0);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>{formatToday()}</Text>
        <Text style={styles.title}>Today</Text>

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{totalCalories}</Text>
            <Text style={styles.statLabel}>calories logged</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{todaysWeight != null ? `${todaysWeight}` : '—'}</Text>
            <Text style={styles.statLabel}>weight today (lb)</Text>
          </Card>
        </View>

        <Pressable onPress={() => router.push('/scan')}>
          <Card style={styles.scanCard}>
            <View style={styles.scanIcon}>
              <Ionicons name="camera" size={24} color={colors.background} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.scanTitle}>Scan a label</Text>
              <Text style={styles.scanSubtitle}>Check a product against your avoid-list</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Card>
        </Pressable>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Logged today</Text>
          <Pressable onPress={() => router.push('/log')}>
            <Text style={styles.sectionAction}>Add entry</Text>
          </Pressable>
        </View>

        {entries.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>Nothing logged yet today. Scan a product or add an entry to get started.</Text>
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {entries.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => e.scan_id && router.push(`/result/${e.scan_id}`)}
                disabled={!e.scan_id}
              >
                <Card style={styles.entryCard}>
                  {e.type === 'scan' && e.verdict && (
                    <View style={[styles.dot, { backgroundColor: verdictColor(e.verdict) }]} />
                  )}
                  {e.type === 'weight' && <Ionicons name="body-outline" size={16} color={colors.textSecondary} />}
                  {e.type === 'food' && <Ionicons name="restaurant-outline" size={16} color={colors.textSecondary} />}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.entryTitle}>{e.description}</Text>
                    <Text style={styles.entryMeta}>
                      {e.type === 'weight' ? `${e.weight} lb` : e.calories != null ? `${e.calories} cal` : 'No calorie data'}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatToday(): string {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  eyebrow: {
    fontFamily: fonts.bodySemiBold,
    color: colors.textMuted,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  title: {
    fontFamily: fonts.displayBold,
    color: colors.textPrimary,
    fontSize: 32,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: { flex: 1, alignItems: 'flex-start' },
  statValue: { fontFamily: fonts.displayBold, color: colors.textPrimary, fontSize: 26 },
  statLabel: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 12, marginTop: 2 },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.accentMuted,
  },
  scanIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 18 },
  scanSubtitle: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  sectionTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 18 },
  sectionAction: { fontFamily: fonts.bodySemiBold, color: colors.accent, fontSize: 13 },
  emptyText: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  entryCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: radii.pill },
  entryTitle: { fontFamily: fonts.bodySemiBold, color: colors.textPrimary, fontSize: 15 },
  entryMeta: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 12, marginTop: 1 },
});
