/**
 * Robo ARM seri protokolü (uygulama -> Arduino). Her komut tek satır ASCII, '\n' ile biter.
 *
 *   S<kanal>:<açı>          Tek servo.            Örn: S0:90
 *   P:<a0>,<a1>,...,<a5>    Tam poz (6 kanal).    Örn: P:90,45,110,75,90,60
 *   V:<1-100>               Hareket hızı (%).
 *   H                       Başlangıç pozuna dön.
 *   ?                       Durum iste. Arduino "POS:a0,...,a5" ile cevap verir.
 *
 * Arduino -> uygulama: "OK", "ERR:<mesaj>", "POS:..." satırları.
 * HC-05 varsayılan olarak 9600 baud çalışır; Arduino tarafı da Serial'i 9600'de açmalıdır.
 */
import type { JointAngles, JointConfig } from './joints';

export const cmdServo = (channel: number, angle: number) => `S${channel}:${Math.round(angle)}`;

export const cmdPose = (joints: JointConfig[], angles: JointAngles) => {
  const arr = new Array(6).fill(-1);
  for (const j of joints) if (j.enabled) arr[j.channel] = Math.round(angles[j.id]);
  return `P:${arr.join(',')}`;
};

export const cmdSpeed = (speed: number) => `V:${Math.round(Math.min(100, Math.max(1, speed)))}`;
export const cmdHome = () => 'H';
export const cmdStatus = () => '?';

export const parsePos = (line: string): number[] | null => {
  if (!line.startsWith('POS:')) return null;
  const nums = line.slice(4).split(',').map((n) => parseInt(n, 10));
  return nums.every((n) => Number.isFinite(n)) ? nums : null;
};
