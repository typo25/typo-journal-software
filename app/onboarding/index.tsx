import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Card } from '@/components/Card';
import { PRESETS, type PresetId } from '@/lib/avoidListPresets';
import { setSetting } from '@/lib/db';

export default function OnboardingScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [selected, setSelected] = useState<PresetId>('moderate');
  const [saving, setSaving] = useState(false);

  const applyPreset = async () => {
    setSaving(true);
    const preset = PRESETS.find((p) => p.id === selected)!;

    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE avoid_list SET enabled = 0');
      for (const category of preset.categories) {
        await db.runAsync('UPDATE avoid_list SET enabled = 1 WHERE category = ?', [category]);
      }
    });

    await setSetting(db, 'avoid_preset', selected);
    await setSetting(db, 'onboarded', '1');

    setSaving(false);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>Welcome</Text>
        <Text style={styles.title}>What should we watch for?</Text>
        <Text style={styles.subtitle}>
          Pick a starting point for your personal avoid-list. Every scan gets checked against
          this list first — you can fine-tune every item later in Settings.
        </Text>

        <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
          {PRESETS.map((preset) => {
            const isSelected = preset.id === selected;
            return (
              <Pressable key={preset.id} onPress={() => setSelected(preset.id)}>
                <Card
                  style={[
                    styles.presetCard,
                    isSelected && { borderColor: colors.accent, backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <View style={styles.presetHeader}>
                    <Text style={styles.presetTitle}>{preset.title}</Text>
                    <View style={[styles.radio, isSelected && styles.radioSelected]}>
                      {isSelected && <Ionicons name="checkmark" size={13} color={colors.background} />}
                    </View>
                  </View>
                  <Text style={styles.presetDescription}>{preset.description}</Text>
                </Card>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label="Set up my avoid-list" onPress={applyPreset} loading={saving} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl },
  eyebrow: {
    fontFamily: fonts.bodySemiBold,
    color: colors.accent,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: spacing.xl,
  },
  title: {
    fontFamily: fonts.displayBold,
    color: colors.textPrimary,
    fontSize: 32,
    letterSpacing: -0.5,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.md,
  },
  presetCard: {
    borderColor: colors.hairline,
  },
  presetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetTitle: {
    fontFamily: fonts.display,
    color: colors.textPrimary,
    fontSize: 19,
  },
  presetDescription: {
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  footer: {
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
});
