# Robo Arm

Arduino Uno'ya bağlı 6 servolu robot kolu, HM-10 (Bluetooth Low Energy) modülü üzerinden kontrol eden Expo uygulaması.

<p align="center">
  <img src="docs/ekran-kontrol.png" alt="Robo Arm kontrol ekranı" width="300">
</p>

## Özellikler
- Uygulama içinden BLE cihaz tarama ve bağlanma
- Kolun canlı önizlemesi
- Her eklem için slider ve kıskaç Aç / Kapat butonları
- "Anında gönder" kapatılıp poz hazırlandıktan sonra tek seferde uygulama
- Poz kaydetme, uygulama ve silme (pozlar uygulama kapanınca silinir)
- Gönderilen ve gelen satırları gösteren terminal

## Donanım
- Arduino Uno
- HM-10 veya uyumlu BLE modülü (ZS-040 kartlı)
- 3 adet MG996R, 3 adet SG90 servo
- Servolar için harici 5V (en az 2A) besleme

### Bağlantılar
| Parça | Arduino | Servo numarası |
|---|---|---|
| Dirsek (MG996R) | D5 | S1 |
| Omuz (MG996R) | D6 | S2 |
| Taban (MG996R) | D7 | S3 |
| Bilek dönüşü (SG90) | D8 | S4 |
| Bilek (SG90) | D9 | S5 |
| Kıskaç (SG90) | D10 | S6 |
| HM-10 TXD | D0 (RX) | |
| HM-10 RXD | D1 (TX), 1K/2K gerilim bölücü ile | |
| HM-10 VCC / GND | 5V / GND | |

Harici beslemenin GND'si Arduino GND'si ile ortak olmalıdır.

Taban ve dirsek kartta ters bağlıdır (taban S3, dirsek S1). Uygulama bu takası `src/services/protocol.ts` içinde yapar.

D0/D1 USB ile ortaktır: Arduino'ya çizim yüklerken D0'daki kabloyu çıkarın.

Arduino çizimi bu depoda yer almaz.

## Protokol
9600 baud; her komut satır sonu (`\n`) ile biter.

| Komut | Anlamı |
|---|---|
| `S<servo>:<açı>` | Tek servo, ör. `S2:90` |
| `A:a1,a2,a3,a4,a5,a6` | Tüm servolar, S1..S6 sırasıyla |
| `V:<1-100>` | Hız (%) |
| `H` | Başlangıç pozisyonu |
| `?` | Durum: `POS:a1,...,a6` |

Cevaplar: `OK`, `ERR:<mesaj>`, `POS:...`

## Teknoloji
- Expo SDK 56 + Expo Router + TypeScript
- NativeWind (Tailwind CSS) + React Native Reusables
- react-native-ble-plx
- react-native-bluetooth-classic (yedek: HC-05, yalnızca Android; `src/services/bluetooth/index.ts` içinden seçilir)
- zustand

## Klasör yapısı
```
src/
  app/          Expo Router ekranları
  components/   ui/ ve özel bileşenler
  constants/    eklem tanımları ve sabitler
  hooks/        özel hook'lar
  lib/          yardımcılar (kinematik, tema)
  services/     Bluetooth ve protokol
  store/        zustand store
  types/        ortak tipler
```

## Çalıştırma
Bluetooth native modül gerektirdiği için Expo Go çalışmaz; development build gerekir.

```bash
npm install
npx expo run:ios --device
# veya
npx expo run:android
```

BLE modülü telefon ayarlarından eşleştirilmez, uygulama içindeki **Bağlan** butonuyla bağlanılır.
