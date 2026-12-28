/**
 * Servo açılarından 3B modelin her parça grubunun dönüşüm matrisini hesaplar.
 * Koordinatlar SolidWorks montajınınkidir (mm, y yukarı); eksenler servo millerinden alındı.
 *
 * Açı kuralları (kalibrasyon ayarı gelince offset eklenecek):
 *  - Taban 90° = kol sağa bakar, 0/180° = öne/arkaya döner
 *  - Omuz: 0° yatay ileri, 90° dik yukarı, 180° yatay geri
 *  - Dirsek: 0° düz uzanır, 90° dik kıvrılır, 180° tam kapanır
 *  - Bilek: 90° önkolla aynı doğrultuda, <90 aşağı, >90 yukarı
 *  - Bilek dönüşü: 90° nötr; kıskacı önkol ekseni etrafında çevirir
 *  - Kıskaç: açı büyüdükçe daha açık (40° kapalı)
 */
import { GRIPPER_CLOSED } from '@/constants/arm';

export type ArmGroup =
  | 'base' | 'turret' | 'upper' | 'fore' | 'roll' | 'hand'
  | 'gearR' | 'gearL' | 'linkR' | 'linkL' | 'clawR' | 'clawL';
export type ArmColor = 'orange' | 'body' | 'servo' | 'metal' | 'white';

export type Vec3 = [number, number, number];
/** Satır öncelikli 3x4 katı dönüşüm: [R | t]. */
export type Mat = number[];

const IDENTITY: Mat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

export function apply(m: Mat, [x, y, z]: Vec3): Vec3 {
  return [
    m[0] * x + m[1] * y + m[2] * z + m[3],
    m[4] * x + m[5] * y + m[6] * z + m[7],
    m[8] * x + m[9] * y + m[10] * z + m[11],
  ];
}

/** a(b(p)) */
function mul(a: Mat, b: Mat): Mat {
  const out = new Array<number>(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      out[r * 4 + c] =
        a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
    }
  }
  return out;
}

/** `point`ten geçen `axis` etrafında `deg` derece dönüş. */
function rotate(axis: Vec3, point: Vec3, deg: number): Mat {
  const len = Math.hypot(...axis);
  const [x, y, z] = [axis[0] / len, axis[1] / len, axis[2] / len];
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = 1 - c;
  const m: Mat = [
    c + x * x * k, x * y * k - z * s, x * z * k + y * s, 0,
    y * x * k + z * s, c + y * y * k, y * z * k - x * s, 0,
    z * x * k - y * s, z * y * k + x * s, c + z * z * k, 0,
  ];
  const moved = apply(m, point);
  m[3] = point[0] - moved[0];
  m[7] = point[1] - moved[1];
  m[11] = point[2] - moved[2];
  return m;
}

// Montajdaki duruşun, yukarıdaki kurallara göre servo açıları
const REST = { base: 99.03, shoulder: 128.61, elbow: 81.52, roll: 92.75, wrist: 52.56 };

// Eklem eksenleri: yön ve üzerindeki bir nokta
const BASE = { axis: [0, 1, 0] as Vec3, at: [-1.77, 40, 125] as Vec3 };
const SHOULDER = { axis: [0.157, 0, 0.988] as Vec3, at: [-3.6, 105.96, 127.8] as Vec3 };
const ELBOW = { axis: [0.157, 0, 0.988] as Vec3, at: [-87.62, 215.36, 155.68] as Vec3 };
const ROLL = { axis: [0.672, 0.733, -0.107] as Vec3, at: [-1.86, 307.79, 147.79] as Vec3 };
const WRIST = { axis: [0.192, -0.032, 0.981] as Vec3, at: [-1.91, 307.83, 147.8] as Vec3 };

// Kıskaç: dişli milleri, kol bağlantı pimleri ve dişli ucundaki pim
const GRIP_AXIS: Vec3 = [-0.159, 0.985, 0.063];
const GEAR_R: Vec3 = [37.5, 300, 135.7];
const GEAR_L: Vec3 = [32.7, 300, 109.2];
const TIP_R: Vec3 = [69.2, 303, 137.7];
const TIP_L: Vec3 = [61.6, 304.3, 97.2];
const LINK_R: Vec3 = [56.2, 301.5, 126.7];
const LINK_L: Vec3 = [53.1, 302, 111.05];

/** Parça dönmeden, pimin gittiği kadar ötelenir (paralel kol mekanizması). */
function follow(pivot: Vec3, pin: Vec3, deg: number): Mat {
  const to = apply(rotate(GRIP_AXIS, pivot, deg), pin);
  return [1, 0, 0, to[0] - pin[0], 0, 1, 0, to[1] - pin[1], 0, 0, 1, to[2] - pin[2]];
}

export function armPose(angles: readonly number[]): Record<ArmGroup, Mat> {
  const [base = 90, shoulder = 90, elbow = 90, roll = 90, wrist = 90, grip = 90] = angles;

  const turret = rotate(BASE.axis, BASE.at, base - REST.base);
  const upper = mul(turret, rotate(SHOULDER.axis, SHOULDER.at, shoulder - REST.shoulder));
  const fore = mul(upper, rotate(ELBOW.axis, ELBOW.at, REST.elbow - elbow));
  const rolled = mul(fore, rotate(ROLL.axis, ROLL.at, roll - REST.roll));
  const hand = mul(rolled, rotate(WRIST.axis, WRIST.at, wrist - REST.wrist));

  const open = Math.max(0, Math.min(60, grip - GRIPPER_CLOSED));

  return {
    base: IDENTITY,
    turret,
    upper,
    fore,
    roll: rolled,
    hand,
    gearR: mul(hand, rotate(GRIP_AXIS, GEAR_R, -open)),
    gearL: mul(hand, rotate(GRIP_AXIS, GEAR_L, open)),
    linkR: mul(hand, rotate(GRIP_AXIS, LINK_R, -open)),
    linkL: mul(hand, rotate(GRIP_AXIS, LINK_L, open)),
    clawR: mul(hand, follow(GEAR_R, TIP_R, -open)),
    clawL: mul(hand, follow(GEAR_L, TIP_L, open)),
  };
}
