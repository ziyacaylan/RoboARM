import * as React from 'react';
import { PanResponder, View } from 'react-native';
import { Text } from '@/components/ui/text';

interface Props {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}

const THUMB = 26;

/** Bağımlılıksız slider: parmakla sürükle ya da çubuğa dokun. */
export function JointSlider({ label, value, min = 0, max = 180, onChange }: Props) {
  const width = React.useRef(1);
  const startX = React.useRef(0);
  const cb = React.useRef(onChange);
  cb.current = onChange;
  const [w, setW] = React.useState(1);

  const toValue = (x: number) => {
    const usable = Math.max(1, width.current - THUMB);
    const ratio = Math.min(1, Math.max(0, (x - THUMB / 2) / usable));
    return Math.round(min + ratio * (max - min));
  };

  const pan = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          startX.current = e.nativeEvent.locationX;
          cb.current(toValue(startX.current));
        },
        onPanResponderMove: (_, g) => cb.current(toValue(startX.current + g.dx)),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max],
  );

  const ratio = (value - min) / (max - min || 1);
  const left = ratio * Math.max(0, w - THUMB);

  return (
    <View className="flex-row items-center gap-3">
      <Text className="w-[92px] text-[15px]">{label}</Text>
      <View
        className="h-11 flex-1 justify-center"
        onLayout={(e) => {
          width.current = e.nativeEvent.layout.width;
          setW(e.nativeEvent.layout.width);
        }}
        {...pan.panHandlers}>
        <View pointerEvents="none" className="h-1.5 rounded-full bg-secondary">
          <View className="h-1.5 rounded-full bg-primary" style={{ width: left + THUMB / 2 }} />
        </View>
        <View
          pointerEvents="none"
          className="absolute rounded-full border-2 border-white bg-primary"
          style={{ width: THUMB, height: THUMB, left }}
        />
      </View>
      <View className="w-[58px] items-center rounded-full border border-border bg-secondary py-1">
        <Text className="text-[15px] font-semibold">{value}°</Text>
      </View>
    </View>
  );
}
