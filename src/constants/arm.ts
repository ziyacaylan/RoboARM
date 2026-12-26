/** 6 servonun tanımı. Sıra, Arduino'daki servo numarasıyla aynıdır (S1..S6):
 *  1 taban, 2 omuz, 3 dirsek, 4 bilek dönüşü, 5 bilek eğimi, 6 kıskaç. */
export interface JointConfig {
  key: 'base' | 'shoulder' | 'elbow' | 'wristPitch' | 'wristRoll' | 'gripper';
  label: string;
  min: number;
  max: number;
}

export const JOINTS: readonly JointConfig[] = [
  { key: 'base', label: 'Taban', min: 0, max: 180 },
  { key: 'shoulder', label: 'Omuz', min: 0, max: 180 },
  { key: 'elbow', label: 'Dirsek', min: 0, max: 180 },
  { key: 'wristRoll', label: 'Bilek dönüşü', min: 0, max: 180 },
  { key: 'wristPitch', label: 'Bilek', min: 0, max: 180 },
  { key: 'gripper', label: 'Kıskaç', min: 0, max: 180 },
];

/** İlk kalibrasyon yapılana kadar kolun durduğu varsayılan pozisyon. */
export const DEFAULT_ANGLES: readonly number[] = [90, 70, 100, 90, 80, 60];

export const GRIPPER_INDEX = 5;
/** Kıskaç Aç / Kapat butonlarının açıları (kalibrasyona göre değişir).
 *  Basılan kıskaç kapalıdan en fazla 45° açılır; fark bunu aşmamalı. */
export const GRIPPER_OPEN = 85;
export const GRIPPER_CLOSED = 40;
