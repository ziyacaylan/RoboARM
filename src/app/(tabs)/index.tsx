import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { ArmPreview } from '@/components/ArmPreview';
import { ConnectionCard } from '@/components/ConnectionCard';
import { JointSlider } from '@/components/JointSlider';
import { Screen } from '@/components/Screen';
import { Button, Card, CardTitle, Pill } from '@/components/ui';
import { colors } from '@/lib/theme';
import { isOnline, useRobot } from '@/state/RobotContext';

export default function ControlScreen() {
  const r = useRobot();
  const online = isOnline(r.status);
  const enabled = r.joints.filter((j) => j.enabled);
  const gripper = enabled.find((j) => j.id === 'gripper');
  const arm = enabled.filter((j) => j.id !== 'gripper');

  return (
    <Screen>
      <ConnectionCard />

      <Card style={{ paddingBottom: 8 }}>
        <CardTitle
          icon="cube-outline"
          title="CANLI GÖRÜNÜM"
          right={<Pill color={online ? colors.success : colors.textMuted} label={online ? 'CANLI' : 'ÇEVRİMDIŞI'} />}
        />
        <ArmPreview angles={r.angles} />
        <View style={styles.stats}>
          {arm.slice(0, 4).map((j, i) => (
            <View key={j.id} style={[styles.stat, i > 0 && styles.statBorder]}>
              <Text style={styles.statLabel}>{j.short}</Text>
              <Text style={styles.statValue}>{r.angles[j.id]}°</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <CardTitle
          icon="game-controller-outline"
          title="MANUEL KONTROL"
          right={
            <View style={styles.liveRow}>
              <Text style={styles.liveText}>Canlı</Text>
              <Switch
                value={r.liveMode}
                onValueChange={r.setLiveMode}
                trackColor={{ true: colors.accent, false: colors.track }}
                thumbColor="#fff"
              />
            </View>
          }
        />
        {arm.map((j) => (
          <JointSlider key={j.id} joint={j} value={r.angles[j.id]} onChange={(v) => r.setAngle(j.id, v)} />
        ))}

        {gripper && (
          <>
            <View style={styles.divider} />
            <View style={styles.gripRow}>
              <Text style={styles.gripLabel}>Kıskaç</Text>
              <Button
                label="Aç"
                variant={r.angles.gripper >= (gripper.min + gripper.max) / 2 ? 'primary' : 'outline'}
                onPress={() => {
                  Haptics.selectionAsync();
                  r.setAngle('gripper', gripper.max);
                }}
                style={{ flex: 1 }}
              />
              <Button
                label="Kapat"
                variant={r.angles.gripper < (gripper.min + gripper.max) / 2 ? 'primary' : 'outline'}
                onPress={() => {
                  Haptics.selectionAsync();
                  r.setAngle('gripper', gripper.min);
                }}
                style={{ flex: 1 }}
              />
            </View>
            <JointSlider joint={gripper} value={r.angles.gripper} onChange={(v) => r.setAngle('gripper', v)} />
          </>
        )}

        <View style={styles.divider} />
        <View style={styles.speedRow}>
          <Ionicons name="speedometer-outline" size={22} color={colors.textMuted} />
          <Slider
            style={{ flex: 1, height: 36 }}
            minimumValue={1}
            maximumValue={100}
            step={1}
            value={r.speed}
            onSlidingComplete={r.setSpeed}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor={colors.track}
            thumbTintColor={colors.accent}
          />
          <Text style={styles.speedText}>%{r.speed}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Button label="Ev" icon="home-outline" variant="ghost" onPress={r.goHome} style={{ flex: 1 }} />
          <Button
            label="Kaydet"
            icon="bookmark-outline"
            variant="ghost"
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              r.savePose();
            }}
            style={{ flex: 1 }}
          />
        </View>
        <Button
          label="POZU UYGULA"
          icon="play"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            r.applyPose();
          }}
          disabled={!online}
          style={{ marginTop: 10, paddingVertical: 16 }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.cardBorder, marginTop: 4, paddingTop: 10 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: colors.cardBorder },
  statLabel: { color: colors.textMuted, fontSize: 13 },
  statValue: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveText: { color: colors.textMuted, fontSize: 13 },
  divider: { height: 1, backgroundColor: colors.cardBorder, marginVertical: 10 },
  gripRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  gripLabel: { color: colors.text, fontSize: 15, width: 84 },
  speedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  speedText: { color: colors.text, fontWeight: '700', width: 48, textAlign: 'right' },
});
