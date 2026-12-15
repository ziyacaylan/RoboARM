# Robo ARM

Arduino tabanlı robot kolunu HC-05 (klasik Bluetooth) üzerinden kontrol eden React Native (Expo) uygulaması.

## Özellikler (v0.1)
- **Kontrol:** eklem başına kaydırıcı + ince ayar (±1°), canlı mod (kaydırırken gönderir) veya "Pozu Uygula", kıskaç Aç/Kapat, hız, Ev pozu
- **Canlı görünüm:** kolun 2D şeması ve taban dönüş göstergesi
- **Pozlar:** kaydet, yeniden adlandır, sırala, sil, tek dokunuşla uygula, sırayla oynat (bekleme + döngü), JSON dışa/içe aktar
- **Terminal:** gönderilen/gelen satırlar, elle komut, hızlı komutlar
- **Ayarlar:** eklem aç/kapat, min/max/ev açıları (servoyu korumak için)
- **Demo modu:** Bluetooth olmadan (Expo Go'da da) arayüzü deneme

## Çalıştırma
HC-05 klasik Bluetooth kullandığı için uygulama **yalnızca Android'de** gerçek kola bağlanır ve Expo Go yerine development build gerekir.

```bash
npm install
npx expo run:android      # USB'ye bağlı Android telefon veya emülatör
# ya da bulutta: npx eas-cli@latest build --profile development --platform android
```

Arayüzü hızlıca görmek için `npx expo start` ile Expo Go'da açıp **Demo modu**nu kullanabilirsiniz.

İlk bağlantıdan önce HC-05'i telefonun Bluetooth ayarlarından eşleştirin (PIN genelde `1234` veya `0000`).

## Arduino
`arduino/robo_arm/robo_arm.ino` dosyasını Arduino IDE ile yükleyin. Bağlantı şeması dosyanın başında.

## Protokol
| Komut | Anlamı |
|---|---|
| `S<kanal>:<açı>` | Tek servo, ör. `S0:90` |
| `P:a0,a1,a2,a3,a4,a5` | Tam poz (`-1` = dokunma) |
| `V:<1-100>` | Hız (%) |
| `H` | Ev pozu |
| `?` | Durum, cevap `POS:...` |

Arduino `OK`, `ERR:<mesaj>` veya `POS:...` ile cevap verir. Seri hız 9600 baud.

## Yapı
```
src/app/            Expo Router ekranları (Kontrol, Pozlar, Terminal, Ayarlar)
src/bluetooth/      HC-05 bağlantısı (react-native-bluetooth-classic)
src/state/          RobotContext: bağlantı, açılar, pozlar, log
src/lib/            protokol, eklem tanımları, tema
src/components/     UI parçaları
arduino/robo_arm/   Arduino çizimi
```
