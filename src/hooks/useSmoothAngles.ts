import * as React from 'react';

/** Hedef açılara yumuşak geçiş yapar; önizleme sıçramak yerine akar. */
export function useSmoothAngles(target: readonly number[], speed = 0.22): number[] {
  const [shown, setShown] = React.useState<number[]>(() => [...target]);
  const current = React.useRef<number[]>([...target]);
  const targetRef = React.useRef(target);
  const raf = React.useRef<number | null>(null);

  targetRef.current = target;

  React.useEffect(() => {
    const step = () => {
      const t = targetRef.current;
      let moving = false;
      const next = current.current.map((v, i) => {
        const diff = (t[i] ?? v) - v;
        if (Math.abs(diff) < 0.05) return t[i] ?? v;
        moving = true;
        return v + diff * speed;
      });
      current.current = next;
      setShown(next);
      raf.current = moving ? requestAnimationFrame(step) : null;
    };
    if (raf.current == null) raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current != null) {
        cancelAnimationFrame(raf.current);
        raf.current = null;
      }
    };
  }, [target, speed]);

  return shown;
}
