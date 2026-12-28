import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as React from 'react';
import { useSmoothAngles } from '@/hooks/useSmoothAngles';
import { createArmScene, type ArmScene } from '@/lib/armScene';

interface Props {
  /** Komut verilen açılar (6 servo). */
  angles: readonly number[];
}

/**
 * Kolun canlı 3B önizlemesi: SolidWorks montajından üretilen modeli çizer;
 * açılar değiştikçe kol yumuşakça yeni konuma geçer.
 */
export function ArmPreview({ angles }: Props) {
  const shown = useSmoothAngles(angles);
  const scene = React.useRef<ArmScene | null>(null);
  const latest = React.useRef(shown);
  latest.current = shown;

  const onContextCreate = React.useCallback((gl: ExpoWebGLRenderingContext) => {
    scene.current = createArmScene(gl);
    scene.current.draw(latest.current);
  }, []);

  React.useEffect(() => {
    scene.current?.draw(shown);
  }, [shown]);

  return <GLView style={{ flex: 1 }} msaaSamples={4} onContextCreate={onContextCreate} />;
}
