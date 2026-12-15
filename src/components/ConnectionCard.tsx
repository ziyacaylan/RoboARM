import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { colors, radius } from '@/lib/theme';
import { isOnline, useRobot } from '@/state/RobotContext';

const signal = (rssi: number | null) =>
  rssi == null ? '' : rssi > -60 ? 'Güçlü sinyal' : rssi > -80 ? 'Orta sinyal' : 'Zayıf sinyal';

export function ConnectionCard() {
  const r = useRobot();
  const [open, setOpen] = useState(false);
  const online = isOnline(r.status);

  const statusText =
    r.status === 'connected'
      ? 'Bağlandı'
      : r.status === 'demo'
        ? 'Demo modu'
        : r.status === 'connecting'
          ? 'Bağlanıyor…'
          : r.status === 'scanning'
            ? 'Taranıyor…'
            : 'Bağlı değil';

  return (
    <Card style={styles.card}>
      <View style={[styles.btIcon, { backgroundColor: online ? colors.bluetooth : colors.surface }]}>
        <Ionicons name="bluetooth" size={26} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: online ? colors.success : colors.textMuted }]} />
          <Text style={styles.name} numberOfLines={1}>
            {r.deviceName ?? 'Robot Kol'}
          </Text>
        </View>
        <Text style={[styles.status, { color: online ? colors.success : colors.textMuted }]}>{statusText}</Text>
      </View>
      {online ? (
        <Button label="Kes" icon="close" variant="outline" onPress={r.disconnect} style={styles.action} />
      ) : (
        <Button
          label="Bağlan"
          icon="bluetooth"
          onPress={() => {
            setOpen(true);
            if (r.btAvailable) r.scan();
          }}
          style={styles.action}
        />
      )}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Cihaz seç</Text>
              {r.status === 'scanning' && <ActivityIndicator color={colors.accent} />}
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>

            {!r.btAvailable && (
              <Text style={styles.hint}>
                HC-05 klasik Bluetooth kullanır ve yalnızca Android development build’de çalışır (Expo Go ve iPhone’da yok).
                Şimdilik demo moduyla arayüzü deneyebilirsiniz.
              </Text>
            )}

            <FlatList
              data={r.devices}
              keyExtractor={(d) => d.id}
              style={{ maxHeight: 320 }}
              ListEmptyComponent={
                r.btAvailable ? (
                  <Text style={styles.hint}>
                    {r.status === 'scanning' ? 'Yakındaki cihazlar aranıyor…' : 'Cihaz bulunamadı. HC-05’in enerjisini kontrol edin ve gerekirse telefonun Bluetooth ayarlarından eşleştirin (PIN 1234).'}
                  </Text>
                ) : undefined
              }
              renderItem={({ item }) => (
                <Pressable
                  style={styles.device}
                  onPress={async () => {
                    setOpen(false);
                    await r.connect(item);
                  }}>
                  <Ionicons name="hardware-chip-outline" size={22} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.deviceName}>{item.name}</Text>
                    <Text style={styles.deviceSub}>
                      {item.bonded ? 'Eşleşmiş' : 'Yeni cihaz'} · {item.id}
                      {item.rssi != null ? ` · ${signal(item.rssi)}` : ''}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              )}
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              {r.btAvailable && (
                <Button
                  label="Tekrar tara"
                  icon="refresh"
                  variant="ghost"
                  onPress={r.scan}
                  disabled={r.status === 'scanning'}
                  style={{ flex: 1 }}
                />
              )}
              <Button
                label="Demo modu"
                icon="flask-outline"
                variant="outline"
                onPress={() => {
                  setOpen(false);
                  r.startDemo();
                }}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  btIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { color: colors.text, fontSize: 17, fontWeight: '800', textTransform: 'uppercase' },
  status: { fontSize: 14, marginTop: 2, fontWeight: '600' },
  action: { paddingVertical: 10, minWidth: 100 },
  backdrop: { flex: 1, backgroundColor: '#000a', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: 20,
    paddingBottom: 40,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sheetTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginVertical: 10 },
  device: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  deviceName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  deviceSub: { color: colors.textMuted, fontSize: 13 },
});
