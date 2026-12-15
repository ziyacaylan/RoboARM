/*
  Robo ARM - Arduino tarafı (HC-05 klasik Bluetooth)

  Bağlantılar (Arduino UNO / Nano):
    HC-05 TXD  -> D10 (Arduino RX, SoftwareSerial)
    HC-05 RXD  <- D11 (Arduino TX) — 1k/2k gerilim bölücüyle 3.3V'a düşürün
    HC-05 VCC  -> 5V,  GND -> GND
    Servolar   -> D3, D5, D6, D9, D7, D8 (kanal 0..5)
    Servoların + ucu ayrı 5-6V güç kaynağından beslenmeli, GND'ler ortak olmalı.

  Protokol (her satır '\n' ile biter):
    S<kanal>:<açı>      tek servo           ör. S0:90
    P:a0,a1,a2,a3,a4,a5 tam poz (-1 = dokunma)
    V:<1-100>           hız (%)
    H                   ev pozu
    ?                   durum -> "POS:a0,...,a5"
  Cevaplar: OK, ERR:<mesaj>, POS:...
*/
#include <Servo.h>
#include <SoftwareSerial.h>

const uint8_t SERVO_COUNT = 6;
const uint8_t SERVO_PINS[SERVO_COUNT] = {3, 5, 6, 9, 7, 8};
const int MIN_ANGLE[SERVO_COUNT] = {0, 15, 0, 0, 0, 10};
const int MAX_ANGLE[SERVO_COUNT] = {180, 165, 180, 180, 180, 90};
const int HOME_ANGLE[SERVO_COUNT] = {90, 90, 90, 90, 90, 60};

SoftwareSerial bt(10, 11);  // RX, TX
Servo servos[SERVO_COUNT];

float current[SERVO_COUNT];
int target[SERVO_COUNT];
uint8_t speedPct = 60;
unsigned long lastStep = 0;

char buf[48];
uint8_t len = 0;

int clampAngle(uint8_t ch, int v) {
  return constrain(v, MIN_ANGLE[ch], MAX_ANGLE[ch]);
}

void reply(const char *msg) {
  bt.println(msg);
  Serial.println(msg);
}

void sendPos() {
  bt.print("POS:");
  for (uint8_t i = 0; i < SERVO_COUNT; i++) {
    bt.print((int)round(current[i]));
    if (i < SERVO_COUNT - 1) bt.print(',');
  }
  bt.println();
}

void handleLine(char *line) {
  Serial.print("<< ");
  Serial.println(line);

  if (line[0] == 'S') {
    char *colon = strchr(line, ':');
    if (!colon) return reply("ERR:format");
    int ch = atoi(line + 1);
    if (ch < 0 || ch >= SERVO_COUNT) return reply("ERR:kanal");
    target[ch] = clampAngle(ch, atoi(colon + 1));
    reply("OK");
  } else if (line[0] == 'P' && line[1] == ':') {
    char *p = line + 2;
    for (uint8_t i = 0; i < SERVO_COUNT && p; i++) {
      int v = atoi(p);
      if (v >= 0) target[i] = clampAngle(i, v);
      p = strchr(p, ',');
      if (p) p++;
    }
    reply("OK");
  } else if (line[0] == 'V' && line[1] == ':') {
    speedPct = constrain(atoi(line + 2), 1, 100);
    reply("OK");
  } else if (line[0] == 'H') {
    for (uint8_t i = 0; i < SERVO_COUNT; i++) target[i] = HOME_ANGLE[i];
    reply("OK");
  } else if (line[0] == '?') {
    sendPos();
  } else {
    reply("ERR:komut");
  }
}

void readSerial(Stream &s) {
  while (s.available()) {
    char c = s.read();
    if (c == '\r') continue;
    if (c == '\n') {
      buf[len] = 0;
      if (len > 0) handleLine(buf);
      len = 0;
    } else if (len < sizeof(buf) - 1) {
      buf[len++] = c;
    } else {
      len = 0;  // taşma: satırı at
    }
  }
}

void setup() {
  Serial.begin(9600);
  bt.begin(9600);  // HC-05 varsayılan baud
  for (uint8_t i = 0; i < SERVO_COUNT; i++) {
    current[i] = target[i] = HOME_ANGLE[i];
    servos[i].attach(SERVO_PINS[i]);
    servos[i].write(HOME_ANGLE[i]);
  }
  Serial.println("Robo ARM hazir");
}

void loop() {
  readSerial(bt);
  readSerial(Serial);  // USB seri monitörden de test edebilirsiniz

  // Yumuşak hareket: hız %100'de her 10 ms'de 3°, %1'de çok yavaş
  unsigned long now = millis();
  if (now - lastStep >= 10) {
    lastStep = now;
    float stepDeg = 0.05 + (speedPct / 100.0) * 3.0;
    for (uint8_t i = 0; i < SERVO_COUNT; i++) {
      float diff = target[i] - current[i];
      if (fabs(diff) < 0.01) continue;
      current[i] += constrain(diff, -stepDeg, stepDeg);
      servos[i].write((int)round(current[i]));
    }
  }
}
