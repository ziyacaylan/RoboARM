import Slider from '@react-native-community/slider';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/lib/theme';
import type { JointConfig } from '@/lib/joints';

export function JointSlider({
  joint,
  value,
  onChange,
}: {
  joint: JointConfig;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label} numberOfLines={1}>
        {joint.label}
      </Text>
      <Pressable hitSlop={8} onPress={() => onChange(value - 1)} style={styles.step}>
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Slider
        style={styles.slider}
        minimumValue={joint.min}
        maximumValue={joint.max}
        step={1}
        value={value}
        onValueChange={onChange}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.track}
        thumbTintColor={colors.accent}
      />
      <Pressable hitSlop={8} onPress={() => onChange(value + 1)} style={styles.step}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{value}°</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  label: { color: colors.text, fontSize: 15, width: 84 },
  slider: { flex: 1, height: 36 },
  step: { width: 22, alignItems: 'center' },
  stepText: { color: colors.textMuted, fontSize: 20, fontWeight: '600' },
  badge: {
    minWidth: 58,
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.bg,
    paddingVertical: 6,
  },
  badgeText: { color: colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
