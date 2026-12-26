/**
 * Bluetooth katmanının ortak sözleşmesi.
 * Ekranlar ve store yalnızca bu arayüzü bilir; HC-05 (klasik) ya da HM-10 (BLE)
 * olması fark etmez.
 */

export type TransportKind = 'classic' | 'ble';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface RobotDevice {
  /** Android'de MAC adresi, iOS BLE'de UUID. */
  id: string;
  name: string;
  /** Daha önce eşleştirilmiş mi (yalnızca klasik Bluetooth). */
  bonded?: boolean;
}

export interface Unsubscribe {
  (): void;
}

export interface RobotTransport {
  readonly kind: TransportKind;

  /** Bluetooth açık mı? */
  isEnabled(): Promise<boolean>;
  /** Gerekli izinleri ister; verildiyse true döner. */
  requestPermissions(): Promise<boolean>;

  /** Eşleşmiş / bulunan cihazları listeler. */
  scan(onDevice: (device: RobotDevice) => void): Promise<void>;
  stopScan(): Promise<void>;

  connect(deviceId: string): Promise<void>;
  disconnect(): Promise<void>;

  /** Ham metin gönderir (satır sonu dahil, protocol.ts hazırlar). */
  send(data: string): Promise<void>;

  /** Arduino'dan gelen satırları dinler. */
  onData(listener: (line: string) => void): Unsubscribe;
  /** Bağlantı durumu değişimlerini dinler. */
  onStatusChange(listener: (status: ConnectionStatus) => void): Unsubscribe;
}
