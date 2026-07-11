import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { Card } from '@/components/Card';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TrendChart } from '@/components/TrendChart';
import { todayStr } from '@/lib/db';

type Mode = 'weight' | 'food';

export default function LogScreen() {
  const db = useSQLiteContext();
  const [mode, setMode] = useState<Mode>('weight');
  const [weight, setWeight] = useState('');
  const [foodDescription, setFoodDescription] = useState('');
  const [calories, setCalories] = useState('');
  const [saving, setSaving] = useState(false);

  const [weightTrend, setWeightTrend] = useState<{ label: string; value: number }[]>([]);
  const [calorieTrend, setCalorieTrend] = useState<{ label: string; value: number }[]>([]);

  const loadTrends = useCallback(async () => {
    const weightRows = await db.getAllAsync<{ date: string; weight: number }>(
      `SELECT date, weight FROM diary_entries WHERE type = 'weight' AND weight IS NOT NULL ORDER BY date ASC LIMIT 14`
    );
    setWeightTrend(weightRows.map((r) => ({ label: shortDate(r.date), value: r.weight })));

    const calorieRows = await db.getAllAsync<{ date: string; total: number }>(
      `SELECT date, SUM(calories) as total FROM diary_entries WHERE calories IS NOT NULL GROUP BY date ORDER BY date ASC LIMIT 14`
    );
    setCalorieTrend(calorieRows.map((r) => ({ label: shortDate(r.date), value: r.total })));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadTrends();
    }, [loadTrends])
  );

  const saveWeight = async () => {
    const value = parseFloat(weight);
    if (!value || value <= 0) return;
    setSaving(true);
    await db.runAsync(
      `INSERT INTO diary_entries (date, type, scan_id, description, calories, weight, created_at)
       VALUES (?, 'weight', NULL, ?, NULL, ?, ?)`,
      [todayStr(), `Weigh-in`, value, new Date().toISOString()]
    );
    setWeight('');
    setSaving(false);
    loadTrends();
  };

  const saveFood = async () => {
    if (!foodDescription.trim()) return;
    setSaving(true);
    const cal = calories ? parseInt(calories, 10) : null;
    await db.runAsync(
      `INSERT INTO diary_entries (date, type, scan_id, description, calories, weight, created_at)
       VALUES (?, 'food', NULL, ?, ?, NULL, ?)`,
      [todayStr(), foodDescription.trim(), cal, new Date().toISOString()]
    );
    setFoodDescription('');
    setCalories('');
    setSaving(false);
    loadTrends();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Weight &amp; Calories</Text>

          <View style={styles.modeSwitch}>
            <ModeButton label="Weight" active={mode === 'weight'} onPress={() => setMode('weight')} />
            <ModeButton label="Food" active={mode === 'food'} onPress={() => setMode('food')} />
          </View>

          <Card>
            {mode === 'weight' ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={styles.fieldLabel}>Today's weight (lb)</Text>
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  placeholder="e.g. 172.4"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
                <PrimaryButton label="Save weight" onPress={saveWeight} loading={saving} />
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <Text style={styles.fieldLabel}>What did you eat?</Text>
                <TextInput
                  value={foodDescription}
                  onChangeText={setFoodDescription}
                  placeholder="e.g. Chicken burrito bowl"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
                <Text style={styles.fieldLabel}>Calories (optional)</Text>
                <TextInput
                  value={calories}
                  onChangeText={setCalories}
                  keyboardType="number-pad"
                  placeholder="e.g. 650"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                />
                <PrimaryButton label="Save entry" onPress={saveFood} loading={saving} />
              </View>
            )}
          </Card>

          <Text style={styles.sectionTitle}>Weight trend</Text>
          <Card>
            <TrendChart points={weightTrend} unit=" lb" />
          </Card>

          <Text style={styles.sectionTitle}>Daily calories</Text>
          <Card>
            <TrendChart points={calorieTrend} unit=" cal" />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ModeButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.modeButton, active && styles.modeButtonActive]}>
      <Text style={[styles.modeButtonText, active && styles.modeButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

function shortDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  title: { fontFamily: fonts.displayBold, color: colors.textPrimary, fontSize: 28, letterSpacing: -0.5 },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  modeButton: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radii.sm },
  modeButtonActive: { backgroundColor: colors.surfaceElevated },
  modeButtonText: { fontFamily: fonts.bodyMedium, color: colors.textMuted, fontSize: 14 },
  modeButtonTextActive: { color: colors.textPrimary },
  fieldLabel: { fontFamily: fonts.bodyMedium, color: colors.textSecondary, fontSize: 13 },
  input: {
    fontFamily: fonts.body,
    color: colors.textPrimary,
    fontSize: 16,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  sectionTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 18, marginTop: spacing.sm },
});
