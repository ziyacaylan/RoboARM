import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { colors } from '@/lib/theme';
import type { JointAngles } from '@/lib/joints';

const W = 300;
const H = 200;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Kolun yandan 2D şeması + tabanın üstten dönüş göstergesi.
 * İleride expo-gl / three.js ile gerçek 3D görünüme çevrilebilir.
 */
export function ArmPreview({ angles }: { angles: JointAngles }) {
  const L1 = 62;
  const L2 = 52;
  const L3 = 26;
  const base = { x: W / 2 - 10, y: H - 34 };

  // Omuz: 90° = dik. Dirsek ve bilek: 90° = bir önceki parçayla aynı doğrultu.
  const a1 = rad(angles.shoulder);
  const a2 = a1 + rad(angles.elbow - 90);
  const a3 = a2 + rad(angles.wristPitch - 90);

  const p1 = { x: base.x + L1 * Math.cos(a1), y: base.y - L1 * Math.sin(a1) };
  const p2 = { x: p1.x + L2 * Math.cos(a2), y: p1.y - L2 * Math.sin(a2) };
  const p3 = { x: p2.x + L3 * Math.cos(a3), y: p2.y - L3 * Math.sin(a3) };

  // Kıskaç açıklığı: küçük açı = kapalı
  const open = Math.max(4, (angles.gripper / 90) * 14);
  const nx = -Math.sin(a3);
  const ny = -Math.cos(a3);
  const jaw = (s: number) =>
    `M ${p3.x + nx * open * s} ${p3.y + ny * open * s} l ${Math.cos(a3) * 16} ${-Math.sin(a3) * 16}`;

  const baseRot = rad(angles.base);
  const dial = { x: W - 34, y: 34, r: 22 };

  return (
    <View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {Array.from({ length: 9 }).map((_, i) => (
          <Line key={i} x1={0} x2={W} y1={H - 34 + i * 4} y2={H - 34 + i * 4} stroke={colors.track} strokeOpacity={0.25 - i * 0.025} />
        ))}
        <Rect x={base.x - 30} y={base.y} width={60} height={14} rx={5} fill={colors.accent} />
        <Rect x={base.x - 20} y={base.y - 8} width={40} height={10} rx={3} fill="#c96f17" />
        <G strokeLinecap="round">
          <Line x1={base.x} y1={base.y} x2={p1.x} y2={p1.y} stroke={colors.accent} strokeWidth={16} />
          <Line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={colors.accent} strokeWidth={12} />
          <Line x1={p2.x} y1={p2.y} x2={p3.x} y2={p3.y} stroke="#c96f17" strokeWidth={9} />
          <Path d={jaw(1)} stroke="#3A4256" strokeWidth={5} />
          <Path d={jaw(-1)} stroke="#3A4256" strokeWidth={5} />
        </G>
        {[base, p1, p2].map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={7} fill="#1a1f2b" stroke="#000" />
        ))}

        <Circle cx={dial.x} cy={dial.y} r={dial.r} fill="none" stroke={colors.track} strokeWidth={2} />
        <Line
          x1={dial.x}
          y1={dial.y}
          x2={dial.x + dial.r * Math.cos(Math.PI - baseRot)}
          y2={dial.y - dial.r * Math.sin(Math.PI - baseRot)}
          stroke={colors.accent}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <Circle cx={dial.x} cy={dial.y} r={3} fill={colors.accent} />
      </Svg>
      <Text style={styles.dialLabel}>Taban (üstten)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dialLabel: { position: 'absolute', right: 6, top: 60, color: colors.textMuted, fontSize: 10 },
});
