import { useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { extractLabelFromPhoto } from '@/lib/claudeVision';
import { computeVerdict } from '@/lib/verdict';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'idle' | 'reading' | 'checking'>('idle');
  const router = useRouter();
  const db = useSQLiteContext();

  const handleCapture = async () => {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    setStage('reading');
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.5 });
      if (!photo?.base64) throw new Error('Could not capture photo.');

      const extracted = await extractLabelFromPhoto(photo.base64);

      if (!extracted.label_readable || extracted.ingredients.length === 0) {
        Alert.alert(
          'Label not readable',
          extracted.notes ?? 'Try getting closer with the ingredients list in frame and good lighting.'
        );
        setBusy(false);
        setStage('idle');
        return;
      }

      setStage('checking');
      const rows = await db.getAllAsync<{ term: string }>(
        'SELECT term FROM avoid_list WHERE enabled = 1'
      );
      const avoidTerms = new Set(rows.map((r) => r.term.trim().toLowerCase()));

      const verdictResult = computeVerdict(extracted.ingredients, extracted.nutrition, avoidTerms);

      const result = await db.runAsync(
        `INSERT INTO scans (created_at, product_name, image_uri, verdict, reasoning, fair_note, ingredients_json, calories, logged)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          new Date().toISOString(),
          extracted.product_name || 'Unknown product',
          photo.uri ?? null,
          verdictResult.verdict,
          verdictResult.reasoning,
          verdictResult.fairNote,
          JSON.stringify({ tagged: verdictResult.taggedIngredients, nutrition: extracted.nutrition }),
          extracted.nutrition?.calories ?? null,
        ]
      );

      router.replace(`/result/${result.lastInsertRowId}`);
    } catch (err) {
      Alert.alert('Scan failed', err instanceof Error ? err.message : 'Something went wrong.');
      setBusy(false);
      setStage('idle');
    }
  };

  if (!permission) {
    return <View style={styles.root} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.root, styles.permissionRoot]}>
        <Ionicons name="camera-outline" size={40} color={colors.textMuted} />
        <Text style={styles.permissionTitle}>Camera access needed</Text>
        <Text style={styles.permissionBody}>
          Ingredient IQ reads product labels through your camera. Nothing is stored beyond your
          device.
        </Text>
        <PrimaryButton label="Enable camera" onPress={requestPermission} style={{ marginTop: spacing.lg }} />
        <PrimaryButton label="Not now" variant="ghost" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.closeButton} hitSlop={12}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.frameHint}>
          <View style={styles.frameBox} />
          <Text style={styles.hintText}>Frame the ingredients list</Text>
        </View>

        <View style={styles.bottomBar}>
          {busy ? (
            <View style={styles.busyRow}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.busyText}>
                {stage === 'reading' ? 'Reading the label…' : 'Checking against your avoid-list…'}
              </Text>
            </View>
          ) : (
            <Pressable onPress={handleCapture} style={styles.shutterOuter}>
              <View style={styles.shutterInner} />
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  overlay: { flex: 1, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', padding: spacing.lg },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(18,19,15,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameHint: { alignItems: 'center', justifyContent: 'center', flex: 1, gap: spacing.md },
  frameBox: {
    width: '82%',
    height: 220,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: 'rgba(241,239,228,0.5)',
    borderStyle: 'dashed',
  },
  hintText: {
    fontFamily: fonts.bodyMedium,
    color: colors.textPrimary,
    fontSize: 14,
    backgroundColor: 'rgba(18,19,15,0.6)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  bottomBar: { alignItems: 'center', paddingBottom: spacing.xxl, minHeight: 120, justifyContent: 'center' },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: radii.pill,
    borderWidth: 4,
    borderColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: radii.pill,
    backgroundColor: colors.textPrimary,
  },
  busyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  busyText: { fontFamily: fonts.bodyMedium, color: colors.textPrimary, fontSize: 14 },
  permissionRoot: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  permissionTitle: { fontFamily: fonts.display, color: colors.textPrimary, fontSize: 22, marginTop: spacing.md },
  permissionBody: {
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
