import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { colors, fonts, spacing } from '@/lib/theme';

interface Point {
  label: string;
  value: number;
}

const CHART_HEIGHT = 120;
const CHART_WIDTH = 300;
const PADDING = 12;

export function TrendChart({ points, unit }: { points: Point[]; unit: string }) {
  if (points.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>No entries yet — log a few days to see your trend.</Text>
      </View>
    );
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const usableWidth = CHART_WIDTH - PADDING * 2;
  const usableHeight = CHART_HEIGHT - PADDING * 2;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? PADDING : PADDING + (i / (points.length - 1)) * usableWidth;
    const y = PADDING + usableHeight - ((p.value - min) / range) * usableHeight;
    return { x, y, value: p.value };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const midY = PADDING + usableHeight / 2;

  return (
    <View>
      <Svg width="100%" height={CHART_HEIGHT} viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}>
        <Line x1={PADDING} y1={midY} x2={CHART_WIDTH - PADDING} y2={midY} stroke={colors.hairline} strokeWidth={1} />
        <Polyline points={polylinePoints} fill="none" stroke={colors.accent} strokeWidth={2.5} />
        {coords.map((c, i) => (
          <Circle key={i} cx={c.x} cy={c.y} r={3.5} fill={colors.accent} />
        ))}
      </Svg>
      <View style={styles.footerRow}>
        <Text style={styles.footerText}>
          {points[0].label} · {min}{unit}
        </Text>
        <Text style={styles.footerText}>
          {points[points.length - 1].label} · {max}{unit}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: { paddingVertical: spacing.lg, alignItems: 'center' },
  emptyText: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  footerText: { fontFamily: fonts.body, color: colors.textMuted, fontSize: 11 },
});
