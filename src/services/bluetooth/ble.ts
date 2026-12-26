import { BleManager, State, type Device, type Subscription } from 'react-native-ble-plx';
import { requestAndroidBluetoothPermissions } from './permissions';
import type {
  ConnectionStatus,
  RobotDevice,
  RobotTransport,
  Unsubscribe,
} from './types';

/** HM-10'un seri port servisi ve karakteristiği. */
const SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
const CHARACTERISTIC_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';
/** HM-10 tek pakette en fazla 20 bayt alır. */
const CHUNK_SIZE = 20;
const SCAN_MS = 6000;
const CONNECT_TIMEOUT_MS = 10000;

/** HM-10 (Bluetooth Low Energy). Android + iOS. */
class BleTransport implements RobotTransport {
  readonly kind = 'ble' as const;

  private manager = new BleManager();
  private deviceId: string | null = null;
  private withoutResponse = false;
  private buffer = '';
  private writeQueue: Promise<unknown> = Promise.resolve();
  private finishScan: (() => void) | null = null;
  private dataListeners = new Set<(line: string) => void>();
  private statusListeners = new Set<(status: ConnectionStatus) => void>();
  private subs: Subscription[] = [];

  /** Açılışta durum kısa süre 'Unknown' olabilir; netleşmesini bekler. */
  isEnabled() {
    return new Promise<boolean>((resolve) => {
      let sub: Subscription | undefined;
      let done = false;
      const finish = (on: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        sub?.remove();
        resolve(on);
      };
      const timer = setTimeout(() => finish(false), 3000);
      sub = this.manager.onStateChange((state) => {
        if (state !== State.Unknown && state !== State.Resetting) {
          finish(state === State.PoweredOn);
        }
      }, true);
      if (done) sub.remove();
    });
  }

  requestPermissions() {
    return requestAndroidBluetoothPermissions();
  }

  async scan(onDevice: (device: RobotDevice) => void) {
    await this.stopScan();
    const seen = new Set<string>();

    await new Promise<void>((resolve, reject) => {
      const end = (error?: Error) => {
        clearTimeout(timer);
        this.finishScan = null;
        void this.manager.stopDeviceScan();
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(() => end(), SCAN_MS);
      this.finishScan = () => end();

      void this.manager.startDeviceScan(null, null, (error, d) => {
        if (error) return end(error);
        if (!d || seen.has(d.id)) return;
        // İsimsiz cihazları ele; FFE0 yayınlayanlar isimsiz de olsa gösterilir.
        const name = d.name || d.localName;
        if (!name && !isSerialDevice(d)) return;
        seen.add(d.id);
        onDevice({ id: d.id, name: name || 'İsimsiz HM-10' });
      });
    });
  }

  async stopScan() {
    this.finishScan?.();
  }

  async connect(deviceId: string) {
    await this.stopScan();
    if (this.deviceId) await this.disconnect();
    this.emitStatus('connecting');
    try {
      const device = await this.manager.connectToDevice(deviceId, {
        timeout: CONNECT_TIMEOUT_MS,
      });
      await device.discoverAllServicesAndCharacteristics();

      const services = await device.services();
      const characteristics = services.some((s) => s.uuid.toLowerCase() === SERVICE_UUID)
        ? await device.characteristicsForService(SERVICE_UUID)
        : [];
      const serial = characteristics.find((c) => c.uuid.toLowerCase() === CHARACTERISTIC_UUID);
      if (!serial) throw new Error('Bu cihaz HM-10 değil (FFE0/FFE1 bulunamadı).');

      this.deviceId = deviceId;
      this.withoutResponse = serial.isWritableWithoutResponse;
      this.subs = [
        this.manager.onDeviceDisconnected(deviceId, () => {
          this.cleanup();
          this.emitStatus('disconnected');
        }),
        serial.monitor((error, c) => {
          // Kopma hatası onDeviceDisconnected ile ele alınır.
          if (error || !c?.value || this.deviceId !== deviceId) return;
          this.receive(atob(c.value));
        }),
      ];
      this.emitStatus('connected');
    } catch (error) {
      this.cleanup();
      await this.manager.cancelDeviceConnection(deviceId).catch(() => undefined);
      this.emitStatus('disconnected');
      throw error;
    }
  }

  async disconnect() {
    const deviceId = this.deviceId;
    this.cleanup();
    if (deviceId) {
      await this.manager.cancelDeviceConnection(deviceId).catch(() => undefined);
    }
    this.emitStatus('disconnected');
  }

  send(data: string) {
    const deviceId = this.deviceId;
    if (!deviceId) return Promise.reject(new Error('Cihaz bağlı değil'));

    // Sıraya al: farklı komutların parçaları birbirine karışmasın.
    const result = this.writeQueue.then(async () => {
      for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const value = btoa(data.slice(i, i + CHUNK_SIZE));
        if (this.withoutResponse) {
          await this.manager.writeCharacteristicWithoutResponseForDevice(
            deviceId, SERVICE_UUID, CHARACTERISTIC_UUID, value,
          );
        } else {
          await this.manager.writeCharacteristicWithResponseForDevice(
            deviceId, SERVICE_UUID, CHARACTERISTIC_UUID, value,
          );
        }
      }
    });
    this.writeQueue = result.catch(() => undefined);
    return result;
  }

  onData(listener: (line: string) => void): Unsubscribe {
    this.dataListeners.add(listener);
    return () => this.dataListeners.delete(listener);
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): Unsubscribe {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  /** Gelen veri parça parça ulaşır; satır tamamlanınca iletilir. */
  private receive(chunk: string) {
    const lines = (this.buffer + chunk).split('\n');
    this.buffer = lines.pop() ?? '';
    for (const line of lines) {
      const text = line.trim();
      if (text) this.dataListeners.forEach((l) => l(text));
    }
  }

  private cleanup() {
    this.subs.forEach((s) => s.remove());
    this.subs = [];
    this.deviceId = null;
    this.buffer = '';
  }

  private emitStatus(status: ConnectionStatus) {
    this.statusListeners.forEach((l) => l(status));
  }
}

function isSerialDevice(device: Device) {
  return device.serviceUUIDs?.some((u) => u.toLowerCase() === SERVICE_UUID) ?? false;
}

export function createBleTransport(): RobotTransport {
  return new BleTransport();
}
