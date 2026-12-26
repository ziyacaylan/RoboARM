import * as React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useSmoothAngles } from '@/hooks/useSmoothAngles';
import { computeArm, project, type Vec3 } from '@/lib/kinematics';

const W = 360;
const H = 300;
const ORIGIN_X = 150;
const ORIGIN_Y = 262;
const UNIT = 41;

const ORANGE = '#FF7A00';
const ORANGE_LIGHT = '#FFA63D';
const DARK = '#0B1426';
const GRAY = '#3A4256';

interface Item {
  depth: number;
  node: React.ReactNode;
}

interface Props {
  /** Komut verilen açılar (6 servo). */
  angles: readonly number[];
}

/**
 * Kolun canlı önizlemesi. Gerçek 3B motoru yerine hafif bir SVG izdüşümü kullanır;
 * açılar değiştikçe kol yumuşakça yeni konuma geçer.
 */
export function ArmPreview({ angles }: Props) {
  const shown = useSmoothAngles(angles);
  const arm = computeArm(shown);
  const P = (v: Vec3) => project(v, ORIGIN_X, ORIGIN_Y, UNIT);

  const items: Item[] = [];

  const link = (key: string, a: Vec3, b: Vec3, width: number, color = ORANGE) => {
    const pa = P(a);
    const pb = P(b);
    const w = width * ((pa.k + pb.k) / 2);
    items.push({
      depth: (pa.depth + pb.depth) / 2,
      node: (
        <G key={key}>
          <Line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={DARK} strokeWidth={w + 4} strokeLinecap="round" />
          <Line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={color} strokeWidth={w} strokeLinecap="round" />
          <Line
            x1={pa.x - w * 0.18}
            y1={pa.y - w * 0.18}
            x2={pb.x - w * 0.18}
            y2={pb.y - w * 0.18}
            stroke="#FFFFFF"
            strokeOpacity={0.28}
            strokeWidth={Math.max(2, w * 0.25)}
            strokeLinecap="round"
          />
        </G>
      ),
    });
  };

  const joint = (key: string, at: Vec3, r: number) => {
    const p = P(at);
    const rr = r * p.k;
    items.push({
      depth: p.depth - 0.01,
      node: (
        <G key={key}>
          <Circle cx={p.x} cy={p.y} r={rr + 2} fill={DARK} />
          <Circle cx={p.x} cy={p.y} r={rr} fill={GRAY} />
          <Circle cx={p.x} cy={p.y} r={rr * 0.62} fill={DARK} stroke={ORANGE} strokeWidth={2.5} />
        </G>
      ),
    });
  };

  link('upper', arm.shoulder, arm.elbow, 20);
  link('fore', arm.elbow, arm.wrist, 16);
  link('hand', arm.wrist, arm.fingerRoot, 13, '#C9CFDD');
  link('fa', arm.fingerA[0], arm.fingerA[1], 6, '#5A6379');
  link('fb', arm.fingerB[0], arm.fingerB[1], 6, '#5A6379');
  link('bar', arm.fingerA[0], arm.fingerB[0], 6, '#5A6379');
  joint('j-shoulder', arm.shoulder, 13);
  joint('j-elbow', arm.elbow, 11);
  joint('j-wrist', arm.wrist, 9);

  items.sort((a, b) => b.depth - a.depth);

  // Zemin ızgarası
  const grid: React.ReactNode[] = [];
  for (let i = -4; i <= 4; i++) {
    const a = P({ x: i, y: -4, z: 0 });
    const b = P({ x: i, y: 4, z: 0 });
    const c = P({ x: -4, y: i, z: 0 });
    const d = P({ x: 4, y: i, z: 0 });
    grid.push(
      <Line key={`gx${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#6C8FD1" strokeOpacity={0.16} strokeWidth={1} />,
      <Line key={`gy${i}`} x1={c.x} y1={c.y} x2={d.x} y2={d.y} stroke="#6C8FD1" strokeOpacity={0.16} strokeWidth={1} />,
    );
  }

  // Taban
  const b0 = P({ x: 0, y: 0, z: 0 });
  const b1 = P({ x: 0, y: 0, z: 0.55 });
  const rx = 1.15 * UNIT;
  const ry = rx * 0.42;
  const m0 = P(arm.baseMarker[0]);
  const m1 = P(arm.baseMarker[1]);
  const topY = b1.y;

  // Kıskaç ucunun zemindeki gölgesi
  const tip = P({ ...arm.fingerA[1], z: 0 });

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <Defs>
        <RadialGradient id="glow" cx="50%" cy="82%" rx="60%" ry="55%">
          <Stop offset="0" stopColor="#2E5CA8" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#2E5CA8" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill="url(#glow)" />
      {grid}
      <Ellipse cx={tip.x} cy={tip.y} rx={16} ry={6} fill="#000" opacity={0.35} />

      <Ellipse cx={b0.x} cy={b0.y} rx={rx} ry={ry} fill={DARK} />
      <Rect x={b0.x - rx} y={topY} width={rx * 2} height={b0.y - topY} fill="#1A2236" />
      <Ellipse cx={b0.x} cy={topY} rx={rx} ry={ry} fill="#2A3350" />
      <Ellipse cx={b0.x} cy={topY} rx={rx * 0.92} ry={ry * 0.92} fill="none" stroke={ORANGE} strokeWidth={2} />
      <Line x1={m0.x} y1={topY - (b0.y - m0.y)} x2={m1.x} y2={topY - (b0.y - m1.y)} stroke={ORANGE_LIGHT} strokeWidth={3} strokeLinecap="round" />

      {items.map((i) => i.node)}
    </Svg>
  );
}
