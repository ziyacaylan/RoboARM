import { ClassicTransport } from './classic';
import { createBleTransport } from './ble';
import type { RobotTransport, TransportKind } from './types';

export * from './types';

/**
 * Hangi modül kullanılıyor? HC-05 -> 'classic', HM-10 -> 'ble'.
 * HC-05'e dönmek için yalnızca bu satır değişir.
 */
const ACTIVE_TRANSPORT: TransportKind = 'ble';

let instance: RobotTransport | null = null;

export function getTransport(): RobotTransport {
  instance ??=
    ACTIVE_TRANSPORT === 'classic' ? new ClassicTransport() : createBleTransport();
  return instance;
}
