import { PlayIcon, PlusIcon, Trash2Icon } from 'lucide-react-native';
import * as React from 'react';
import { TextInput, View } from 'react-native';
import { Panel } from '@/components/Panel';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRobot } from '@/store/robot';

export default function PosesScreen() {
  const poses = useRobot((s) => s.poses);
  const savePose = useRobot((s) => s.savePose);
  const deletePose = useRobot((s) => s.deletePose);
  const applyPose = useRobot((s) => s.applyPose);
  const [name, setName] = React.useState('');

  return (
    <Screen>
      <Text className="text-2xl font-extrabold">Pozlar</Text>
      <Panel>
        <View className="flex-row items-center gap-2 p-3">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Poz adı (isteğe bağlı)"
            placeholderTextColor="#7F8BA3"
            className="h-11 flex-1 rounded-xl border border-border bg-secondary px-3 text-foreground"
          />
          <Button
            onPress={() => {
              savePose(name);
              setName('');
            }}>
            <Icon as={PlusIcon} className="size-4 text-primary-foreground" />
            <Text>Kaydet</Text>
          </Button>
        </View>
        <Text className="px-4 pb-3 text-xs text-muted-foreground">Mevcut slider konumunu poz olarak kaydeder.</Text>
      </Panel>

      {poses.length === 0 ? (
        <Text className="mt-4 text-center text-muted-foreground">Henüz kayıtlı poz yok.</Text>
      ) : (
        poses.map((p) => (
          <Panel key={p.id}>
            <View className="flex-row items-center gap-3 p-3">
              <View className="flex-1">
                <Text className="font-semibold">{p.name}</Text>
                <Text className="text-xs text-muted-foreground">{p.angles.join('° · ')}°</Text>
              </View>
              <Button size="icon" onPress={() => applyPose(p.angles)}>
                <Icon as={PlayIcon} className="size-4 text-primary-foreground" />
              </Button>
              <Button size="icon" variant="secondary" onPress={() => deletePose(p.id)}>
                <Icon as={Trash2Icon} className="size-4" />
              </Button>
            </View>
          </Panel>
        ))
      )}
    </Screen>
  );
}
