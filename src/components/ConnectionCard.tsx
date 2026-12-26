import { BluetoothIcon, XIcon } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';
import { DevicePicker } from '@/components/DevicePicker';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useRobot } from '@/store/robot';

const LABEL = {
  disconnected: 'Bağlı değil',
  connecting: 'Bağlanıyor…',
  connected: 'Bağlandı',
} as const;

export function ConnectionCard() {
  const status = useRobot((s) => s.status);
  const device = useRobot((s) => s.device);
  const disconnect = useRobot((s) => s.disconnect);
  const [open, setOpen] = React.useState(false);
  const connected = status === 'connected';

  return (
    <>
      <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3">
        <View className="size-12 items-center justify-center rounded-full bg-blue-600">
          <Icon as={BluetoothIcon} className="size-6 text-white" />
        </View>
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <View
              className={cn(
                'size-2.5 rounded-full',
                connected ? 'bg-green-500' : status === 'connecting' ? 'bg-yellow-400' : 'bg-red-500',
              )}
            />
            <Text className="font-bold uppercase" numberOfLines={1}>
              {device?.name ?? 'Arduino Uno'}
            </Text>
          </View>
          <Text className={cn('text-sm', connected ? 'text-green-400' : 'text-muted-foreground')}>
            {LABEL[status]}
          </Text>
        </View>
        {connected ? (
          <Button variant="outline" className="border-primary" onPress={() => void disconnect()}>
            <Icon as={XIcon} className="size-4" />
            <Text>Kes</Text>
          </Button>
        ) : (
          <Button onPress={() => setOpen(true)} disabled={status === 'connecting'}>
            <Text>Bağlan</Text>
          </Button>
        )}
      </View>
      <DevicePicker visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
