import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import type { BluetoothDevice } from 'react-native-bluetooth-classic';

/**
 * HC-05 / HC-06 klasik Bluetooth (SPP / RFCOMM) bağlantısı.
 * Klasik Bluetooth seri profili yalnızca Android'de kullanılabilir; iOS bu modüllere bağlanmaya izin vermez.
 * Expo Go'da native modül olmadığından uygulama demo moduna düşer.
 */
export type ScannedDevice = { id: string; name: string; bonded: boolean; rssi: number | null };

type RNBC = typeof import('react-native-bluetooth-classic').default;
let rnbc: RNBC | null | undefined;

function lib(): RNBC | null {
  if (rnbc !== undefined) return rnbc;
  if (Platform.OS !== 'android' || !NativeModules.RNBluetoothClassic) return (rnbc = null);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  rnbc = (require('react-native-bluetooth-classic') as { default: RNBC }).default;
  return rnbc;
}

export const isBluetoothAvailable = () => lib() !== null;

export async function requestPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const api = typeof Platform.Version === 'number' ? Platform.Version : parseInt(String(Platform.Version), 10);
  const perms =
    api >= 31
      ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const res = await PermissionsAndroid.requestMultiple(perms);
  return Object.values(res).every((r) => r === PermissionsAndroid.RESULTS.GRANTED);
}

const toScanned = (d: BluetoothDevice): ScannedDevice => {
  const rssi = d.extra?.get?.('rssi');
  return { id: d.address, name: d.name || d.address, bonded: !!d.bonded, rssi: typeof rssi === 'number' ? rssi : null };
};

async function ensureReady(): Promise<RNBC> {
  const bt = lib();
  if (!bt) throw new Error('Bluetooth bu derlemede yok (Expo Go / iOS). Android development build kullanın.');
  if (!(await requestPermissions())) throw new Error('Bluetooth izni verilmedi.');
  if (!(await bt.isBluetoothEnabled())) {
    const ok = await bt.requestBluetoothEnabled().catch(() => false);
    if (!ok) throw new Error('Telefonun Bluetooth’u kapalı.');
  }
  return bt;
}

/** Önce eşleşmiş cihazlar (HC-05 genelde buradadır), sonra çevredeki yeni cihazlar. */
export async function scan(onDevice: (d: ScannedDevice) => void): Promise<void> {
  const bt = await ensureReady();
  const bonded = await bt.getBondedDevices();
  bonded.forEach((d) => onDevice(toScanned(d)));
  const found = await bt.startDiscovery().catch(() => [] as BluetoothDevice[]);
  found.forEach((d) => onDevice(toScanned(d)));
}

export const stopScan = () => lib()?.cancelDiscovery().catch(() => undefined);

export class BtLink {
  private device: BluetoothDevice | null = null;
  private subs: { remove: () => void }[] = [];

  constructor(
    private onLine: (line: string) => void,
    private onDisconnected: () => void,
  ) {}

  async connect(address: string) {
    const bt = await ensureReady();
    await bt.cancelDiscovery().catch(() => undefined);
    // HC-05 varsayılan PIN'i 1234 / 0000. Eşleşmemişse Android eşleştirme penceresini açar.
    const d = await bt.connectToDevice(address, { delimiter: '\n', charset: 'ascii' } as never);
    this.device = d;
    this.subs.push(
      d.onDataReceived((e) => {
        const line = String(e.data ?? '').replace(/\r?\n?$/, '');
        if (line) this.onLine(line);
      }),
      bt.onDeviceDisconnected((e) => {
        if (e.device?.address !== address) return;
        this.cleanup();
        this.onDisconnected();
      }),
    );
    return d;
  }

  write(line: string) {
    return this.device?.write(line + '\n', 'ascii').catch(() => false) ?? Promise.resolve(false);
  }

  async disconnect() {
    const d = this.device;
    this.cleanup();
    if (d) await d.disconnect().catch(() => undefined);
  }

  private cleanup() {
    this.subs.forEach((s) => s.remove());
    this.subs = [];
    this.device = null;
  }
}
