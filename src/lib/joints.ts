export type JointId = 'base' | 'shoulder' | 'elbow' | 'wristPitch' | 'wristRoll' | 'gripper';

export type JointConfig = {
  id: JointId;
  /** Arduino tarafındaki servo indeksi (0..5) */
  channel: number;
  label: string;
  short: string;
  min: number;
  max: number;
  home: number;
  enabled: boolean;
};

export const DEFAULT_JOINTS: JointConfig[] = [
  { id: 'base', channel: 0, label: 'Taban', short: 'Taban', min: 0, max: 180, home: 90, enabled: true },
  { id: 'shoulder', channel: 1, label: 'Omuz', short: 'Omuz', min: 15, max: 165, home: 90, enabled: true },
  { id: 'elbow', channel: 2, label: 'Dirsek', short: 'Dirsek', min: 0, max: 180, home: 90, enabled: true },
  { id: 'wristPitch', channel: 3, label: 'Bilek', short: 'Bilek', min: 0, max: 180, home: 90, enabled: true },
  { id: 'wristRoll', channel: 4, label: 'Bilek Dönüş', short: 'Dönüş', min: 0, max: 180, home: 90, enabled: false },
  { id: 'gripper', channel: 5, label: 'Kıskaç', short: 'Kıskaç', min: 10, max: 90, home: 60, enabled: true },
];

export type JointAngles = Record<JointId, number>;

export const homeAngles = (joints: JointConfig[]): JointAngles =>
  Object.fromEntries(joints.map((j) => [j.id, j.home])) as JointAngles;

export const clampAngle = (j: JointConfig, v: number) => Math.round(Math.min(j.max, Math.max(j.min, v)));
