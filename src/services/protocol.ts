/**
 * Arduino ile konuşulan komut formatı. Bluetooth türünden bağımsızdır;
 * HC-05'ten HM-10'a geçince bu dosya değişmez.
 *
 * Giden komutlar (her biri '\n' ile biter):
 *   S<servo>:<açı>        -> "S1:90"        tek servo
 *   A:<a1>,<a2>,...,<a6>  -> "A:90,90,..."  tüm servolar
 */

export const SERVO_COUNT = 6;
export const MIN_ANGLE = 0;
export const MAX_ANGLE = 180;

export type ServoAngles = readonly number[];

const clamp = (angle: number) =>
  Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, Math.round(angle)));

/**
 * Kartta taban ve dirsek servoları ters bağlı: taban S3'te, dirsek S1'de.
 * Uygulama sırası (0 taban, 2 dirsek) ile Arduino sırası arasında çevirir.
 * Takas kendi kendinin tersi olduğu için gelen POS için de kullanılır.
 */
const CHANNEL = [2, 1, 0, 3, 4, 5];

export const swapChannels = (angles: ServoAngles): number[] => CHANNEL.map((i) => angles[i]);

export function encodeServo(servo: number, angle: number): string {
  if (!Number.isInteger(servo) || servo < 1 || servo > SERVO_COUNT) {
    throw new RangeError(`Servo 1-${SERVO_COUNT} arasında olmalı: ${servo}`);
  }
  return `S${CHANNEL[servo - 1] + 1}:${clamp(angle)}\n`;
}

export function encodeAll(angles: ServoAngles): string {
  return `A:${swapChannels(angles).map(clamp).join(',')}\n`;
}
