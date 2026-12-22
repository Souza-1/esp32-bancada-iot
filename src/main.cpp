#include <Arduino.h>

constexpr uint8_t TRIG_PIN = 13;
constexpr uint8_t ECHO_PIN = 12;
constexpr uint8_t LED_ONBOARD = 2;
constexpr uint8_t BUZZER_PIN = 25;
constexpr uint8_t BUZZER_CH = 0;
constexpr int BUZZER_FREQ_HZ = 2200;

constexpr unsigned long TIMEOUT_US = 30000UL;
constexpr unsigned long SENSOR_PERIOD_MS = 120UL;

unsigned long lastSensorMs = 0;
unsigned long lastBeepMs = 0;
bool beepState = false;
bool hasReading = false;
float lastDistanceCm = 0.0f;
unsigned long currentIntervalMs = 0;
const char* currentZone = "sem_eco";

unsigned long calcularIntervaloMs(float cm) {
  if (cm < 5.0f) return 50UL;
  if (cm < 10.0f) return 100UL;
  if (cm < 15.0f) return 130UL;
  if (cm <= 20.0f) return 160UL;
  if (cm <= 25.0f) return 190UL;
  if (cm <= 30.0f) return 220UL;
  if (cm <= 35.0f) return 250UL;
  return 400UL;
}

const char* calcularZona(float cm) {
  if (cm < 10.0f) return "critico";
  if (cm <= 20.0f) return "alerta_medio";
  if (cm <= 30.0f) return "atencao";
  return "longe";
}

void setBuzzer(bool on) {
  if (on) {
    ledcWriteTone(BUZZER_PIN, BUZZER_FREQ_HZ);
  } else {
    ledcWriteTone(BUZZER_PIN, 0);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_ONBOARD, OUTPUT);

  ledcAttach(BUZZER_PIN, BUZZER_FREQ_HZ, 8);

  digitalWrite(TRIG_PIN, LOW);
  digitalWrite(LED_ONBOARD, LOW);
  setBuzzer(false);
  delay(500);
}

void loop() {
  const unsigned long now = millis();

  if (now - lastSensorMs >= SENSOR_PERIOD_MS) {
    lastSensorMs = now;

    digitalWrite(TRIG_PIN, LOW);
    delayMicroseconds(2);
    digitalWrite(TRIG_PIN, HIGH);
    delayMicroseconds(10);
    digitalWrite(TRIG_PIN, LOW);

    unsigned long duracao = pulseIn(ECHO_PIN, HIGH, TIMEOUT_US);

    if (duracao == 0) {
      hasReading = false;
      currentIntervalMs = 0;
      currentZone = "sem_eco";
      digitalWrite(LED_ONBOARD, LOW);
      setBuzzer(false);
      beepState = false;

      Serial.println("{\"status\":\"fora_de_alcance\",\"distanciaCm\":null,\"distanciaM\":null,\"zona\":\"sem_eco\",\"intervaloMs\":0,\"alerta\":false}");
    } else {
      hasReading = true;
      lastDistanceCm = (duracao * 0.0343f) / 2.0f;
      currentIntervalMs = calcularIntervaloMs(lastDistanceCm);
      currentZone = calcularZona(lastDistanceCm);
      bool alerta = lastDistanceCm < 10.0f;

      Serial.print("{\"status\":\"ok\",\"distanciaCm\":");
      Serial.print(lastDistanceCm, 1);
      Serial.print(",\"distanciaM\":");
      Serial.print(lastDistanceCm / 100.0f, 2);
      Serial.print(",\"zona\":\"");
      Serial.print(currentZone);
      Serial.print("\",\"intervaloMs\":");
      Serial.print(currentIntervalMs);
      Serial.print(",\"alerta\":");
      Serial.print(alerta ? "true" : "false");
      Serial.println("}");
    }
  }

  if (hasReading && currentIntervalMs > 0) {
    if (now - lastBeepMs >= currentIntervalMs) {
      lastBeepMs = now;
      beepState = !beepState;
      digitalWrite(LED_ONBOARD, beepState ? HIGH : LOW);
      setBuzzer(beepState);
    }
  }
}