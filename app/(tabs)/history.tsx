import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing, verdictColor, verdictLabel } from '@/lib/theme';
import { Card } from '@/components/Card';
import { VerdictBadge } from '@/components/VerdictBadge';
import type { Verdict } from '@/lib/theme';

interface ScanRow {
  id: number;
  created_at: string;
  product_name: string;
  verdict: Verdict;
}

type Filter = 'all' | Verdict;

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [scans, setScans] = useState<ScanRow[]>([]);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    const rows = await db.getAllAsync<ScanRow>(
      'SELECT id, created_at, product_name, verdict FROM scans ORDER BY created_at DESC'
    );
    setScans(rows);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = filter === 'all' ? scans : scans.filter((s) => s.verdict === filter);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <View style={styles.filterRow}>
          <FilterChip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterChip label="Avoid" active={filter === 'avoid'} color={verdictColor('avoid')} onPress={() => setFilter('avoid')} />
          <FilterChip label="Caution" active={filter === 'caution'} color={verdictColor('caution')} onPress={() => setFilter('caution')} />
          <FilterChip label="Good" active={filter === 'good'} color={verdictColor('good')} onPress={() => setFilter('good')} />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Card>
            <Text style={styles.emptyText}>No scans yet in this filter.</Text>
          </Card>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/result/${item.id}`)}>
            <Card style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item.product_name}</Text>
                <Text style={styles.date}>{formatDate(item.created_at)}</Text>
              </View>
              <VerdictBadge verdict={item.verdict} size="small" />
            </Card>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
      />
    </SafeAreaView>
  );
}

function FilterChip({
  label,
  active,
  onPress,
  color,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  color?: string;
}) {
  const chipColor = color ?? colors.accent;
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: chipColor + '22', borderColor: chipColor },
      ]}
    >
      <Text style={[styles.chipText, active && { color: chipColor }]}>{label}</Text>
    </Pressable>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  title: { fontFamily: fonts.displayBold, color: colors.textPrimary, fontSize: 32, letterSpacing: -0.5 },
  filterRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  chipText: { fontFamily: fonts.bodyMedium, color: colors.textSecondary, fontSize: 13 },
  listContent: { padding: spacing.lg, paddingTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  productName: { fontFamily: fonts.bodySemiBold, color: colors.textPrimary, fontSize: 15 },
  date: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 12, marginTop: 2 },
  emptyText: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 14 },
});
