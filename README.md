# Robo Arm

Arduino Uno + 6 servo robot kolunu HM-10 (Bluetooth Low Energy) üzerinden kontrol eden Expo uygulaması.

## Teknoloji
- Expo SDK 56 (dev build) + Expo Router + TypeScript
- NativeWind (Tailwind CSS) + React Native Reusables (shadcn/ui tarzı bileşenler)
- react-native-ble-plx (HM-10 için)
- react-native-bluetooth-classic (yedek: HC-05, `src/services/bluetooth/index.ts` içinden seçilir)
- zustand (durum yönetimi)

## Klasör yapısı
```
src/
  app/          Expo Router ekranları
  components/   ui/ (Reusables bileşenleri) + özel bileşenler
  hooks/        özel hook'lar
  services/     bluetooth/ vb. servisler
  store/        zustand store'ları
  types/        ortak tipler
  constants/    sabitler
  lib/          yardımcılar (cn, tema)
```

## Çalıştırma
Bluetooth native modül gerektirdiği için Expo Go çalışmaz; dev build gerekir:
```
npx expo run:android
```
Not: HM-10 telefon ayarlarından eşleştirilmez, uygulama içinden bağlanılır. HC-05 seçeneği yalnızca Android'de çalışır.
