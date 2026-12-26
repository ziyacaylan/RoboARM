import RNBluetoothClassic, { BluetoothDevice } from 'react-native-bluetooth-classic';
import { requestAndroidBluetoothPermissions } from './permissions';
import type {
  ConnectionStatus,
  RobotDevice,
  RobotTransport,
  Unsubscribe,
} from './types';

/** HC-05 (Bluetooth Classic / SPP). Yalnızca Android. */
export class ClassicTransport implements RobotTransport {
  readonly kind = 'classic' as const;

  private device: BluetoothDevice | null = null;
  private dataListeners = new Set<(line: string) => void>();
  private statusListeners = new Set<(status: ConnectionStatus) => void>();
  private dataSub: { remove(): void } | null = null;
  private disconnectSub: { remove(): void } | null = null;

  isEnabled() {
    return RNBluetoothClassic.isBluetoothEnabled();
  }

  requestPermissions() {
    return requestAndroidBluetoothPermissions();
  }

  async scan(onDevice: (device: RobotDevice) => void) {
    const seen = new Set<string>();
    const emit = (d: { address: string; name?: string | null }, bonded: boolean) => {
      if (seen.has(d.address)) return;
      seen.add(d.address);
      onDevice({ id: d.address, name: d.name || d.address, bonded });
    };

    // 1) Telefonda zaten eşleşmiş cihazlar (anında)
    const bonded = await RNBluetoothClassic.getBondedDevices();
    bonded.forEach((d) => emit(d, true));

    // 2) Çevredeki eşleşmemiş cihazlar (yaklaşık 12 sn sürer)
    const found = await RNBluetoothClassic.startDiscovery();
    found.forEach((d) => emit(d, false));
  }

  async stopScan() {
    await RNBluetoothClassic.cancelDiscovery().catch(() => undefined);
  }

  async connect(deviceId: string) {
    this.emitStatus('connecting');
    try {
      // Eşleşmemiş cihazsa önce eşleştir (Android PIN penceresi açar).
      const bonded = await RNBluetoothClassic.getBondedDevices();
      if (!bonded.some((d) => d.address === deviceId)) {
        await RNBluetoothClassic.pairDevice(deviceId);
      }
      const device = await RNBluetoothClassic.connectToDevice(deviceId, {
        delimiter: '\n',
      });
      this.device = device;
      this.dataSub = device.onDataReceived((e) => {
        this.dataListeners.forEach((l) => l(e.data.trim()));
      });
      this.disconnectSub = RNBluetoothClassic.onDeviceDisconnected(() => {
        this.cleanup();
        this.emitStatus('disconnected');
      });
      this.emitStatus('connected');
    } catch (error) {
      this.cleanup();
      this.emitStatus('disconnected');
      throw error;
    }
  }

  async disconnect() {
    const device = this.device;
    this.cleanup();
    await device?.disconnect().catch(() => undefined);
    this.emitStatus('disconnected');
  }

  async send(data: string) {
    if (!this.device) throw new Error('Cihaz bağlı değil');
    await this.device.write(data);
  }

  onData(listener: (line: string) => void): Unsubscribe {
    this.dataListeners.add(listener);
    return () => this.dataListeners.delete(listener);
  }

  onStatusChange(listener: (status: ConnectionStatus) => void): Unsubscribe {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  private cleanup() {
    this.dataSub?.remove();
    this.disconnectSub?.remove();
    this.dataSub = this.disconnectSub = this.device = null;
  }

  private emitStatus(status: ConnectionStatus) {
    this.statusListeners.forEach((l) => l(status));
  }
}
