import { View } from 'react-native';
import { Panel } from '@/components/Panel';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/ui/text';
import { getTransport } from '@/services/bluetooth';

export default function SettingsScreen() {
  const kind = getTransport().kind;
  return (
    <Screen>
      <Text className="text-2xl font-extrabold">Ayarlar</Text>
      <Panel title="Bağlantı">
        <View className="gap-1 p-4">
          <Text>Bluetooth türü: {kind === 'classic' ? 'Klasik (HC-05)' : 'BLE (HM-10)'}</Text>
          <Text className="text-sm text-muted-foreground">
            Servo kalibrasyonu, açı sınırları ve hız ayarları sonraki adımda eklenecek.
          </Text>
        </View>
      </Panel>
    </Screen>
  );
}
