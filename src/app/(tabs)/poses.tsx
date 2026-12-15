import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Alert, Modal, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Button, Card, CardTitle } from '@/components/ui';
import { colors, radius } from '@/lib/theme';
import { isOnline, useRobot, type Pose } from '@/state/RobotContext';

export default function PosesScreen() {
  const r = useRobot();
  const [delay, setDelay] = useState(1500);
  const [loop, setLoop] = useState(false);
  const [editing, setEditing] = useState<Pose | null>(null);
  const [name, setName] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const online = isOnline(r.status);
  const enabled = r.joints.filter((j) => j.enabled);

  return (
    <Screen>
      <Card>
        <CardTitle icon="albums-outline" title={`POZLAR (${r.poses.length})`} />
        {r.poses.length === 0 && (
          <Text style={styles.empty}>Henüz kayıtlı poz yok. Kontrol ekranında kolu ayarlayıp “Kaydet”e basın.</Text>
        )}
        {r.poses.map((p, i) => {
          const active = r.playingPoseId === p.id;
          return (
            <View key={p.id} style={[styles.pose, active && { borderColor: colors.accent }]}>
              <Text style={styles.index}>{i + 1}</Text>
              <Pressable style={{ flex: 1 }} onPress={() => r.applyPose(p.angles)} disabled={!online}>
                <Text style={styles.poseName}>{p.name}</Text>
                <Text style={styles.poseAngles} numberOfLines={1}>
                  {enabled.map((j) => `${j.short} ${p.angles[j.id]}°`).join(' · ')}
                </Text>
              </Pressable>
              <View style={styles.actions}>
                <Pressable hitSlop={6} onPress={() => r.movePose(p.id, -1)}>
                  <Ionicons name="chevron-up" size={20} color={colors.textMuted} />
                </Pressable>
                <Pressable hitSlop={6} onPress={() => r.movePose(p.id, 1)}>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </Pressable>
                <Pressable
                  hitSlop={6}
                  onPress={() => {
                    setEditing(p);
                    setName(p.name);
                  }}>
                  <Ionicons name="create-outline" size={20} color={colors.textMuted} />
                </Pressable>
                <Pressable
                  hitSlop={6}
                  onPress={() =>
                    Alert.alert('Pozu sil', `“${p.name}” silinsin mi?`, [
                      { text: 'Vazgeç', style: 'cancel' },
                      { text: 'Sil', style: 'destructive', onPress: () => r.deletePose(p.id) },
                    ])
                  }>
                  <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </Card>

      <Card>
        <CardTitle icon="play-circle-outline" title="SIRAYLA OYNAT" />
        <View style={styles.row}>
          <Text style={styles.label}>Bekleme</Text>
          <Slider
            style={{ flex: 1, height: 36 }}
            minimumValue={300}
            maximumValue={5000}
            step={100}
            value={delay}
            onValueChange={setDelay}
            minimumTrackTintColor={colors.accent}
            maximumTrackTintColor={colors.track}
            thumbTintColor={colors.accent}
          />
          <Text style={styles.value}>{(delay / 1000).toFixed(1)} sn</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Döngü</Text>
          <View style={{ flex: 1 }} />
          <Switch value={loop} onValueChange={setLoop} trackColor={{ true: colors.accent, false: colors.track }} thumbColor="#fff" />
        </View>
        {r.isPlaying ? (
          <Button label="DURDUR" icon="stop" variant="danger" onPress={r.stop} style={{ marginTop: 10 }} />
        ) : (
          <Button
            label="OYNAT"
            icon="play"
            onPress={() => r.play({ delayMs: delay, loop })}
            disabled={!online || r.poses.length === 0}
            style={{ marginTop: 10 }}
          />
        )}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          label="Dışa aktar"
          icon="share-outline"
          variant="ghost"
          onPress={() => Share.share({ message: r.exportPoses(), title: 'Robo ARM pozları' })}
          disabled={r.poses.length === 0}
          style={{ flex: 1 }}
        />
        <Button label="İçe aktar" icon="download-outline" variant="ghost" onPress={() => setImportOpen(true)} style={{ flex: 1 }} />
      </View>

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <View style={styles.backdrop}>
          <Card style={{ width: '86%' }}>
            <Text style={styles.modalTitle}>Pozu yeniden adlandır</Text>
            <TextInput value={name} onChangeText={setName} style={styles.input} autoFocus placeholderTextColor={colors.textMuted} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Button label="Vazgeç" variant="outline" onPress={() => setEditing(null)} style={{ flex: 1 }} />
              <Button
                label="Kaydet"
                onPress={() => {
                  if (editing) r.renamePose(editing.id, name.trim() || editing.name);
                  setEditing(null);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal visible={importOpen} transparent animationType="fade" onRequestClose={() => setImportOpen(false)}>
        <View style={styles.backdrop}>
          <Card style={{ width: '90%' }}>
            <Text style={styles.modalTitle}>JSON yapıştırın</Text>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              style={[styles.input, { height: 160, textAlignVertical: 'top' }]}
              multiline
              placeholder='{"poses":[...]}'
              placeholderTextColor={colors.textMuted}
            />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Button label="Vazgeç" variant="outline" onPress={() => setImportOpen(false)} style={{ flex: 1 }} />
              <Button
                label="İçe aktar"
                onPress={() => {
                  try {
                    const n = r.importPoses(importText);
                    setImportOpen(false);
                    setImportText('');
                    Alert.alert('Tamam', `${n} poz eklendi.`);
                  } catch {
                    Alert.alert('Hata', 'Geçerli bir Robo ARM JSON’u değil.');
                  }
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  pose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  index: { color: colors.accent, fontWeight: '900', fontSize: 18, width: 22, textAlign: 'center' },
  poseName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  poseAngles: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  label: { color: colors.text, fontSize: 15, width: 70 },
  value: { color: colors.text, fontWeight: '700', width: 56, textAlign: 'right' },
  backdrop: { flex: 1, backgroundColor: '#000a', alignItems: 'center', justifyContent: 'center' },
  modalTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
  input: {
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
    fontSize: 15,
  },
});
