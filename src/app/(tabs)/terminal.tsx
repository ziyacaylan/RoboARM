import { SendIcon } from 'lucide-react-native';
import * as React from 'react';
import { TextInput, View } from 'react-native';
import { Panel } from '@/components/Panel';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useRobot } from '@/store/robot';

const PREFIX = { tx: '→', rx: '←', sys: '•' } as const;

export default function TerminalScreen() {
  const log = useRobot((s) => s.log);
  const clearLog = useRobot((s) => s.clearLog);
  const sendRaw = useRobot((s) => s.sendRaw);
  const connected = useRobot((s) => s.status === 'connected');
  const [text, setText] = React.useState('');

  const submit = () => {
    if (!text.trim()) return;
    sendRaw(text.trim());
    setText('');
  };

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <Text className="text-2xl font-extrabold">Terminal</Text>
        <Button variant="ghost" onPress={clearLog}>
          <Text>Temizle</Text>
        </Button>
      </View>
      <Panel>
        <View className="min-h-[260px] gap-1 p-3">
          {log.length === 0 ? (
            <Text className="text-sm text-muted-foreground">Gönderilen ve gelen satırlar burada görünür.</Text>
          ) : (
            log.map((l) => (
              <Text
                key={l.id}
                className={cn(
                  'font-mono text-sm',
                  l.dir === 'tx' && 'text-primary',
                  l.dir === 'rx' && 'text-green-400',
                  l.dir === 'sys' && 'text-muted-foreground',
                )}>
                {PREFIX[l.dir]} {l.text}
              </Text>
            ))
          )}
        </View>
      </Panel>
      <View className="flex-row items-center gap-2">
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          editable={connected}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={connected ? 'Komut (örn. S1:90)' : 'Önce cihaza bağlanın'}
          placeholderTextColor="#7F8BA3"
          className="h-11 flex-1 rounded-xl border border-border bg-secondary px-3 font-mono text-foreground"
        />
        <Button size="icon" onPress={submit} disabled={!connected}>
          <Icon as={SendIcon} className="size-4 text-primary-foreground" />
        </Button>
      </View>
    </Screen>
  );
}
