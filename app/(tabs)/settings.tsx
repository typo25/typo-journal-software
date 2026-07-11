import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput, Pressable } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { Card } from '@/components/Card';
import { CATEGORY_LABELS, CATEGORY_NOTES } from '@/lib/ingredients';

interface AvoidRow {
  id: number;
  term: string;
  category: string;
  enabled: number;
  is_custom: number;
}

const CATEGORY_ORDER = [
  'synthetic_dye',
  'seed_oil',
  'hfcs',
  'artificial_sweetener',
  'preservative',
  'trans_fat',
  'custom',
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<AvoidRow[]>([]);
  const [customTerm, setCustomTerm] = useState('');

  const load = useCallback(async () => {
    const data = await db.getAllAsync<AvoidRow>('SELECT * FROM avoid_list ORDER BY term ASC');
    setRows(data);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const toggle = async (row: AvoidRow) => {
    const next = row.enabled ? 0 : 1;
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, enabled: next } : r)));
    await db.runAsync('UPDATE avoid_list SET enabled = ? WHERE id = ?', [next, row.id]);
  };

  const addCustom = async () => {
    const term = customTerm.trim();
    if (!term) return;
    await db.runAsync(
      'INSERT OR IGNORE INTO avoid_list (term, category, enabled, is_custom) VALUES (?, ?, 1, 1)',
      [term, 'custom']
    );
    setCustomTerm('');
    load();
  };

  const removeCustom = async (row: AvoidRow) => {
    await db.runAsync('DELETE FROM avoid_list WHERE id = ?', [row.id]);
    load();
  };

  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    items: rows.filter((r) => r.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Avoid List</Text>
        <Text style={styles.subtitle}>
          Toggle anything you want scans to flag as an automatic "Avoid." Everything else still
          shows up in the ingredient detail view, just without the veto.
        </Text>

        {grouped.map((group) => (
          <View key={group.category} style={{ gap: spacing.sm }}>
            <Text style={styles.categoryTitle}>{CATEGORY_LABELS[group.category] ?? group.category}</Text>
            {CATEGORY_NOTES[group.category] && (
              <Text style={styles.categoryNote}>{CATEGORY_NOTES[group.category]}</Text>
            )}
            <Card style={{ gap: 0, padding: 0 }}>
              {group.items.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    idx < group.items.length - 1 && styles.itemBorder,
                  ]}
                >
                  <Text style={styles.itemLabel}>{item.term}</Text>
                  {item.is_custom ? (
                    <View style={styles.customRowActions}>
                      <Switch
                        value={!!item.enabled}
                        onValueChange={() => toggle(item)}
                        trackColor={{ false: colors.border, true: colors.accent }}
                        thumbColor={colors.textPrimary}
                      />
                      <Pressable onPress={() => removeCustom(item)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  ) : (
                    <Switch
                      value={!!item.enabled}
                      onValueChange={() => toggle(item)}
                      trackColor={{ false: colors.border, true: colors.accent }}
                      thumbColor={colors.textPrimary}
                    />
                  )}
                </View>
              ))}
            </Card>
          </View>
        ))}

        <Text style={styles.categoryTitle}>Add your own</Text>
        <Card style={styles.addCard}>
          <TextInput
            value={customTerm}
            onChangeText={setCustomTerm}
            placeholder="e.g. palm oil"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            onSubmitEditing={addCustom}
            returnKeyType="done"
          />
          <Pressable onPress={addCustom} style={styles.addButton}>
            <Ionicons name="add" size={20} color={colors.background} />
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  title: { fontFamily: fonts.displayBold, color: colors.textPrimary, fontSize: 32, letterSpacing: -0.5 },
  subtitle: { fontFamily: fonts.body, color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: -spacing.sm },
  categoryTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 17 },
  categoryNote: {
    fontFamily: fonts.body,
    color: colors.textMuted,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: -spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
  },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  itemLabel: { fontFamily: fonts.body, color: colors.textPrimary, fontSize: 14.5, flex: 1, marginRight: spacing.sm },
  customRowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  addCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    color: colors.textPrimary,
    fontSize: 15,
  },
  addButton: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
