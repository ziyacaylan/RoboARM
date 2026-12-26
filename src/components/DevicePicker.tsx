import { BluetoothIcon, XIcon } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { getTransport, type RobotDevice } from '@/services/bluetooth';
import { useRobot } from '@/store/robot';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Çevredeki cihazları listeler; seçilene bağlanır. */
export function DevicePicker({ visible, onClose }: Props) {
  const connect = useRobot((s) => s.connect);
  const [devices, setDevices] = React.useState<RobotDevice[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [connecting, setConnecting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const transport = getTransport();
    setBusy(true);
    setMessage(null);
    setDevices([]);
    try {
      if (!(await transport.requestPermissions())) {
        setMessage('Bluetooth izni verilmedi.');
        return;
      }
      if (!(await transport.isEnabled())) {
        setMessage('Bluetooth kapalı. Açıp tekrar deneyin.');
        return;
      }
      await transport.scan((d) => setDevices((prev) => (prev.some((p) => p.id === d.id) ? prev : [...prev, d])));
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Cihazlar alınamadı.');
    } finally {
      setBusy(false);
    }
  }, []);

  React.useEffect(() => {
    if (visible) void load();
  }, [visible, load]);

  const pick = async (device: RobotDevice) => {
    setConnecting(true);
    setMessage(null);
    try {
      await connect(device);
      onClose();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Bağlanılamadı.');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/60" onPress={onClose} />
      <View className="max-h-[70%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-5">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-lg font-bold">Cihaz seç</Text>
          <Button size="icon" variant="ghost" onPress={onClose}>
            <Icon as={XIcon} className="size-5" />
          </Button>
        </View>
        <Text className="mb-3 text-sm text-muted-foreground">
          HM-10'a güç verin (ışığı yanıp sönmeli). Telefon ayarlarından eşleştirme gerekmez.
        </Text>

        {connecting ? (
          <View className="my-3 flex-row items-center gap-3">
            <ActivityIndicator color="#FF7A00" />
            <Text className="text-sm text-muted-foreground">Bağlanıyor…</Text>
          </View>
        ) : null}
        {busy && !connecting ? (
          <View className="my-3 flex-row items-center gap-3">
            <ActivityIndicator color="#FF7A00" />
            <Text className="text-sm text-muted-foreground">Cihazlar aranıyor… (yaklaşık 6 sn)</Text>
          </View>
        ) : null}
        {message ? <Text className="my-2 text-destructive">{message}</Text> : null}
        {!busy && !connecting && !message && devices.length === 0 ? (
          <Text className="my-2 text-muted-foreground">Cihaz bulunamadı.</Text>
        ) : null}

        <ScrollView>
          {devices.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => pick(d)}
              disabled={connecting}
              className="mb-2 flex-row items-center gap-3 rounded-xl border border-border bg-secondary p-3 active:opacity-70">
              <Icon as={BluetoothIcon} className="size-5 text-primary" />
              <View className="flex-1">
                <Text className="font-semibold">{d.name}</Text>
                <Text className="text-xs text-muted-foreground">
                  {d.id}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <Button variant="outline" className="mt-3" onPress={load} disabled={busy}>
          <Text>Yenile</Text>
        </Button>
      </View>
    </Modal>
  );
}
