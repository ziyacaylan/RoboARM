import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button, Card, CardTitle } from '@/components/ui';
import type { JointConfig } from '@/lib/joints';
import { colors, radius } from '@/lib/theme';
import { useRobot } from '@/state/RobotContext';

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.max(0, Math.min(180, v)));
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <Pressable onPress={() => set(value - 5)} hitSlop={6} style={styles.stepBtn}>
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{value}°</Text>
      <Pressable onPress={() => set(value + 5)} hitSlop={6} style={styles.stepBtn}>
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

function JointRow({ j }: { j: JointConfig }) {
  const r = useRobot();
  return (
    <View style={styles.joint}>
      <View style={styles.jointHead}>
        <Text style={styles.jointName}>{j.label}</Text>
        <Text style={styles.channel}>Servo {j.channel}</Text>
        <View style={{ flex: 1 }} />
        <Switch
          value={j.enabled}
          onValueChange={(v) => r.updateJoint(j.id, { enabled: v })}
          trackColor={{ true: colors.accent, false: colors.track }}
          thumbColor="#fff"
        />
      </View>
      {j.enabled && (
        <View style={styles.steppers}>
          <Stepper label="Min" value={j.min} onChange={(v) => r.updateJoint(j.id, { min: Math.min(v, j.max - 5) })} />
          <Stepper label="Max" value={j.max} onChange={(v) => r.updateJoint(j.id, { max: Math.max(v, j.min + 5) })} />
          <Stepper
            label="Ev"
            value={j.home}
            onChange={(v) => r.updateJoint(j.id, { home: Math.min(j.max, Math.max(j.min, v)) })}
          />
        </View>
      )}
    </View>
  );
}

export default function SettingsScreen() {
  const r = useRobot();
  return (
    <Screen>
      <Card>
        <CardTitle icon="options-outline" title="EKLEMLER VE LİMİTLER" />
        <Text style={styles.hint}>
          Servoyu mekanik sınırının ötesine zorlamamak için her eklemin min/max açısını ayarlayın. “Ev”, Ev düğmesine
          basınca gidilen açıdır.
        </Text>
        {r.joints.map((j) => (
          <JointRow key={j.id} j={j} />
        ))}
        <Button label="Varsayılanlara dön" icon="refresh" variant="ghost" onPress={r.resetJoints} style={{ marginTop: 8 }} />
      </Card>

      <Card>
        <CardTitle icon="bluetooth" title="BAĞLANTI" />
        <Text style={styles.hint}>
          Modül: HC-05 / HC-06 (klasik Bluetooth, seri port profili). Yalnızca Android. İlk seferde telefonun Bluetooth
          ayarlarından eşleştirin (PIN genelde 1234). Arduino çizimi projedeki arduino/robo_arm klasöründe.
        </Text>
        <Text style={styles.hint}>Bluetooth kullanılabilir: {r.btAvailable ? 'Evet' : 'Hayır (Expo Go / iOS)'}</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 10 },
  joint: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  jointHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  jointName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  channel: { color: colors.textMuted, fontSize: 12 },
  steppers: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  stepper: { alignItems: 'center', gap: 4 },
  stepLabel: { color: colors.textMuted, fontSize: 12 },
  stepBtn: { position: 'absolute' },
  stepBtnText: { color: colors.accent, fontSize: 22, fontWeight: '800' },
  stepValue: { color: colors.text, fontSize: 16, fontWeight: '700', marginHorizontal: 26 },
});
