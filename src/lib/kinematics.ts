/**
 * Kolun açılarından 3B eklem noktalarını hesaplar ve ekrana izdüşürür.
 * Birimler göreli; ArmPreview ölçekler. Eksenler: x sağ, y ileri (uzak), z yukarı.
 *
 * Açı kuralları (kalibrasyon ayarı gelince offset eklenecek):
 *  - Taban 90° = kol sağa bakar, 0/180° = öne/arkaya döner
 *  - Omuz: 0° yatay ileri, 90° dik yukarı, 180° yatay geri
 *  - Dirsek: 0° düz uzanır, 90° dik kıvrılır, 180° tam kapanır
 *  - Bilek: 90° önkolla aynı doğrultuda, <90 aşağı, >90 yukarı
 *  - Bilek dönüşü: 90° nötr; kıskaç parmaklarını eksen etrafında çevirir
 *  - Kıskaç: açı büyüdükçe daha açık
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const LENGTHS = {
  baseHeight: 0.9,
  upperArm: 2.2,
  forearm: 2.0,
  hand: 0.7,
  finger: 0.85,
} as const;

const rad = (deg: number) => (deg * Math.PI) / 180;

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });

export interface ArmGeometry {
  base: Vec3;
  shoulder: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  fingerRoot: Vec3;
  fingerA: [Vec3, Vec3];
  fingerB: [Vec3, Vec3];
  /** Taban dönüşünü gösteren çizgi (zemin düzleminde). */
  baseMarker: [Vec3, Vec3];
}

export function computeArm(angles: readonly number[]): ArmGeometry {
  const [base = 90, shoulder = 90, elbow = 90, roll = 90, wrist = 90, grip = 90] = angles;

  const psi = rad(base - 90);
  const d: Vec3 = { x: Math.cos(psi), y: Math.sin(psi), z: 0 }; // kolun düzlemindeki "ileri"
  const m: Vec3 = { x: -Math.sin(psi), y: Math.cos(psi), z: 0 }; // düzleme dik yatay eksen
  const up: Vec3 = { x: 0, y: 0, z: 1 };

  const dirAt = (phiDeg: number): Vec3 => {
    const phi = rad(phiDeg);
    return add(scale(d, Math.cos(phi)), scale(up, Math.sin(phi)));
  };

  const phi1 = shoulder;
  const phi2 = phi1 - elbow;
  const phi3 = phi2 + (wrist - 90);

  const origin: Vec3 = { x: 0, y: 0, z: 0 };
  const shoulderPt = add(origin, scale(up, LENGTHS.baseHeight));
  const elbowPt = add(shoulderPt, scale(dirAt(phi1), LENGTHS.upperArm));
  const wristPt = add(elbowPt, scale(dirAt(phi2), LENGTHS.forearm));
  const handDir = dirAt(phi3);
  const fingerRoot = add(wristPt, scale(handDir, LENGTHS.hand));

  // Eksene dik, düzlem içindeki vektör ve bilek dönüşü ile çevrilmiş yanal eksen
  const phi3r = rad(phi3);
  const q = add(scale(d, -Math.sin(phi3r)), scale(up, Math.cos(phi3r)));
  const rho = rad(roll - 90);
  const lateral = add(scale(q, Math.cos(rho)), scale(m, Math.sin(rho)));

  const gap = 0.08 + 0.36 * (Math.max(0, Math.min(180, grip)) / 180);
  const tipDir = scale(handDir, LENGTHS.finger);
  const a0 = add(fingerRoot, scale(lateral, gap));
  const b0 = add(fingerRoot, scale(lateral, -gap));

  return {
    base: origin,
    shoulder: shoulderPt,
    elbow: elbowPt,
    wrist: wristPt,
    fingerRoot,
    fingerA: [a0, add(a0, tipDir)],
    fingerB: [b0, add(b0, tipDir)],
    baseMarker: [origin, scale(d, 0.75)],
  };
}

export interface Projected {
  x: number;
  y: number;
  /** Büyük değer = izleyiciden uzak (önce çizilmeli). */
  depth: number;
  /** Perspektif ölçeği (yakın > 1). */
  k: number;
}

const AZ = rad(-30);
const EL = rad(24);

/** 3B noktayı (SVG piksel) 2B'ye taşır; origin base'in ekran konumudur. */
export function project(p: Vec3, originX: number, originY: number, unit: number): Projected {
  const xr = p.x * Math.cos(AZ) - p.y * Math.sin(AZ);
  const yr = p.x * Math.sin(AZ) + p.y * Math.cos(AZ);
  const k = 1 / (1 + yr * 0.035);
  const up = p.z * Math.cos(EL) + yr * Math.sin(EL);
  return { x: originX + xr * unit * k, y: originY - up * unit * k, depth: yr, k };
}
