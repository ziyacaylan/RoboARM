import { useRouter } from 'expo-router';
import { BoxIcon, GamepadIcon, PlayIcon, SettingsIcon } from 'lucide-react-native';
import { Image, Switch, useWindowDimensions, View } from 'react-native';
import { ArmPreview } from '@/components/ArmPreview';
import { ConnectionCard } from '@/components/ConnectionCard';
import { JointSlider } from '@/components/JointSlider';
import { Panel } from '@/components/Panel';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { GRIPPER_CLOSED, GRIPPER_INDEX, GRIPPER_OPEN, JOINTS } from '@/constants/arm';
import { cn } from '@/lib/utils';
import { useRobot } from '@/store/robot';

const SUMMARY = [0, 1, 2, 4]; // taban, omuz, dirsek, bilek eğimi

export default function ControlScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 768;

  const angles = useRobot((s) => s.angles);
  const status = useRobot((s) => s.status);
  const liveSend = useRobot((s) => s.liveSend);
  const setLiveSend = useRobot((s) => s.setLiveSend);
  const setAngle = useRobot((s) => s.setAngle);
  const sendCurrent = useRobot((s) => s.sendCurrent);
  const connected = status === 'connected';

  const preview = (
    <Panel
      title="Canlı görünüm"
      icon={BoxIcon}
      className={wide ? 'flex-1' : undefined}
      right={
        <View className={cn('rounded-full px-3 py-1', connected ? 'bg-green-500/15' : 'bg-secondary')}>
          <Text className={cn('text-xs font-bold', connected ? 'text-green-400' : 'text-muted-foreground')}>
            {connected ? '● CANLI' : 'ÖNİZLEME'}
          </Text>
        </View>
      }>
      <View style={{ height: wide ? 420 : 250 }}>
        <ArmPreview angles={angles} />
      </View>
      <View className="flex-row border-t border-border">
        {SUMMARY.map((i, n) => (
          <View key={i} className={cn('flex-1 items-center py-3', n > 0 && 'border-l border-border')}>
            <Text className="text-xs text-muted-foreground">{JOINTS[i].label}</Text>
            <Text className="text-xl font-bold">{angles[i]}°</Text>
          </View>
        ))}
      </View>
    </Panel>
  );

  const controls = (
    <Panel title="Manuel kontrol" icon={GamepadIcon} className={wide ? 'flex-1' : undefined}>
      <View className="gap-1 px-4 pb-4 pt-2">
        {JOINTS.map((j, i) => (
          <JointSlider
            key={j.key}
            label={j.label}
            value={angles[i]}
            min={j.min}
            max={j.max}
            onChange={(v) => setAngle(i, v)}
          />
        ))}

        <View className="mt-2 flex-row items-center gap-3 border-t border-border pt-3">
          <Text className="w-[92px] text-[15px]">Kıskaç</Text>
          <Button
            className="flex-1"
            variant={angles[GRIPPER_INDEX] >= GRIPPER_OPEN ? 'default' : 'outline'}
            onPress={() => setAngle(GRIPPER_INDEX, GRIPPER_OPEN)}>
            <Text>Aç</Text>
          </Button>
          <Button
            className="flex-1"
            variant={angles[GRIPPER_INDEX] <= GRIPPER_CLOSED ? 'default' : 'outline'}
            onPress={() => setAngle(GRIPPER_INDEX, GRIPPER_CLOSED)}>
            <Text>Kapat</Text>
          </Button>
        </View>

        <View className="mt-2 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[15px]">Anında gönder</Text>
            <Text className="text-xs text-muted-foreground">
              Kapalıyken slider yalnızca önizlemeyi değiştirir.
            </Text>
          </View>
          <Switch
            value={liveSend}
            onValueChange={setLiveSend}
            trackColor={{ true: '#FF7A00', false: '#2A3350' }}
            thumbColor="#fff"
          />
        </View>

        <Button className="mt-3 h-12" onPress={sendCurrent} disabled={!connected}>
          <Icon as={PlayIcon} className="size-5 text-primary-foreground" />
          <Text className="font-bold uppercase">Pozu uygula</Text>
        </Button>
        {!connected ? (
          <Text className="text-center text-xs text-muted-foreground">Göndermek için önce cihaza bağlanın.</Text>
        ) : null}
      </View>
    </Panel>
  );

  return (
    <Screen>
      <View className="flex-row items-center gap-3">
        <Image source={require('../../../assets/images/icon.png')} style={{ width: 40, height: 40, borderRadius: 10 }} />
        <Text className="flex-1 text-2xl font-extrabold tracking-wide">
          ROBO <Text className="text-2xl font-extrabold text-primary">ARM</Text>
        </Text>
        <Button size="icon" variant="secondary" className="rounded-full" onPress={() => router.push('/settings')}>
          <Icon as={SettingsIcon} className="size-5" />
        </Button>
      </View>

      <ConnectionCard />

      {wide ? (
        <View className="flex-row items-stretch gap-3">
          {preview}
          {controls}
        </View>
      ) : (
        <>
          {preview}
          {controls}
        </>
      )}
    </Screen>
  );
}
