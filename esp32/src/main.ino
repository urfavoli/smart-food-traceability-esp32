/*
 * Smart Food Traceability (Sujet 08) — ESP32 Firmware
 *
 * Pinout:
 *   - DHT22 sensor  : GPIO 4
 *   - Green LED     : GPIO 25 (Normal)
 *   - Red LED       : GPIO 26 (Alert)
 *   - I2C OLED (opt): SDA 21 / SCL 22 (when ENABLE_OLED is true)
 *
 * MQTT Contract (EMQX Cloud TLS port 8883):
 *   - Publish : <MQTT_PREFIX>/telemetry
 *   - Publish : <MQTT_PREFIX>/status   (retained, LWT = offline)
 *   - Sub     : <MQTT_PREFIX>/cmd      (QoS 1, SET_ALERT)
 *
 * Required Arduino libraries:
 *   - PubSubClient
 *   - DHT sensor library (Adafruit) + Adafruit Unified Sensor
 *   - (Optional if ENABLE_OLED true) Adafruit GFX + Adafruit SSD1306
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <time.h>

#if __has_include("../config/config.h")
  #include "../config/config.h"
#else
  #error "Missing esp32/config/config.h — copy esp32/config/config.example.h to esp32/config/config.h"
#endif

#ifndef SIMULATION_MODE
  #define SIMULATION_MODE false
#endif
#ifndef ENABLE_OLED
  #define ENABLE_OLED false
#endif
#ifndef PUBLISH_INTERVAL_MS
  #define PUBLISH_INTERVAL_MS 5000
#endif

#if ENABLE_OLED
  #include <Wire.h>
  #include <Adafruit_GFX.h>
  #include <Adafruit_SSD1306.h>
  #define OLED_WIDTH   128
  #define OLED_HEIGHT  64
  #define OLED_SDA_PIN 21
  #define OLED_SCL_PIN 22
  #define OLED_ADDR    0x3C
  Adafruit_SSD1306 display(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);
  bool oledReady = false;
#endif

// Hardware pins
#define DHT_PIN       4
#define DHT_TYPE      DHT22
#define LED_GREEN_PIN 25
#define LED_RED_PIN   26

// Timing constants
static const unsigned long WIFI_RETRY_DELAY_MS = 500;
static const int WIFI_MAX_RETRIES              = 40;   // ~20s per attempt
static const unsigned long MQTT_RETRY_DELAY_MS = 5000;
static const time_t MIN_VALID_EPOCH            = 1700000000; // Nov 2023

// Topics built from MQTT_PREFIX
String topicTelemetry;
String topicStatus;
String topicCmd;
String mqttClientId;

WiFiClientSecure espClient;
PubSubClient mqtt(espClient);
DHT dht(DHT_PIN, DHT_TYPE);

bool alertActive = false;
unsigned long lastPublishMs = 0;
unsigned long lastMqttAttemptMs = 0;
float simTemp = 3.8f;
float simHum = 65.0f;

void applyLedState(bool isAlert) {
  alertActive = isAlert;
  digitalWrite(LED_RED_PIN, alertActive ? HIGH : LOW);
  digitalWrite(LED_GREEN_PIN, alertActive ? LOW : HIGH);
}

#if ENABLE_OLED
void updateOled(float temp, float hum, bool hasReading) {
  if (!oledReady) return;
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println(F("SUJET 08 // TRACE"));
  display.println(alertActive ? F("STATUS: [ ALERTE ]") : F("STATUS: [ OK ]"));
  display.println(F("------------------"));
  if (hasReading) {
    display.print(F("T: "));
    display.print(temp, 1);
    display.println(F(" C"));
    display.print(F("H: "));
    display.print(hum, 1);
    display.println(F(" %"));
  } else {
    display.println(F("SENSOR: WAIT/ERR"));
  }
  display.print(F("MQTT: "));
  display.println(mqtt.connected() ? F("ONLINE") : F("OFFLINE"));
  display.display();
}
#endif

// Lightweight JSON parser for incoming SET_ALERT command (avoids extra library)
bool parseSetAlertState(const String& json, bool& outState) {
  if (json.indexOf("SET_ALERT") == -1) return false;
  int stateIdx = json.indexOf("\"state\"");
  if (stateIdx == -1) return false;
  int colonIdx = json.indexOf(':', stateIdx);
  if (colonIdx == -1) return false;

  String tail = json.substring(colonIdx + 1);
  tail.trim();
  if (tail.startsWith("true")) {
    outState = true;
    return true;
  }
  if (tail.startsWith("false")) {
    outState = false;
    return true;
  }
  return false;
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  msg.reserve(length + 1);
  for (unsigned int i = 0; i < length; i++) {
    msg += static_cast<char>(payload[i]);
  }
  Serial.print(F("[MQTT RX] "));
  Serial.print(topic);
  Serial.print(F(" -> "));
  Serial.println(msg);

  if (String(topic) == topicCmd) {
    bool nextState = false;
    if (parseSetAlertState(msg, nextState)) {
      applyLedState(nextState);
      Serial.print(F("[CMD] SET_ALERT -> "));
      Serial.println(nextState ? F("ON (RED)") : F("OFF (GREEN)"));
    } else {
      Serial.println(F("[CMD] Ignored unknown payload"));
    }
  }
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print(F("[WIFI] Connecting to 2.4 GHz SSID: "));
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < WIFI_MAX_RETRIES) {
    delay(WIFI_RETRY_DELAY_MS);
    Serial.print('.');
    retries++;
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print(F("[WIFI] Connected, IP: "));
    Serial.println(WiFi.localIP());
    configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  } else {
    Serial.println(F("[WIFI] Connection failed (check 2.4 GHz band & credentials)"));
  }
}

// Returns Unix seconds when NTP is synced, or 0 if unsynced
time_t getValidUnixTimestamp() {
  time_t now = time(nullptr);
  return (now >= MIN_VALID_EPOCH) ? now : 0;
}

bool connectMQTT() {
  if (WiFi.status() != WL_CONNECTED) return false;
  if (mqtt.connected()) return true;

  unsigned long nowMs = millis();
  if (lastMqttAttemptMs != 0 && (nowMs - lastMqttAttemptMs) < MQTT_RETRY_DELAY_MS) {
    return false;
  }
  lastMqttAttemptMs = nowMs;

  char lwtPayload[128];
  snprintf(lwtPayload, sizeof(lwtPayload),
           "{\"deviceId\":\"%s\",\"status\":\"offline\"}", DEVICE_ID);

  Serial.print(F("[MQTT] Connecting to "));
  Serial.print(MQTT_HOST);
  Serial.print(':');
  Serial.print(MQTT_PORT);
  Serial.print(F(" as "));
  Serial.println(mqttClientId);

  // LWT with QoS 1 and retained = true on status topic
  bool ok = mqtt.connect(
    mqttClientId.c_str(),
    MQTT_USER,
    MQTT_PASS,
    topicStatus.c_str(),
    1,
    true,
    lwtPayload
  );

  if (!ok) {
    Serial.print(F("[MQTT] Failed, rc="));
    Serial.println(mqtt.state());
    return false;
  }

  Serial.println(F("[MQTT] Connected"));

  char onlinePayload[128];
  snprintf(onlinePayload, sizeof(onlinePayload),
           "{\"deviceId\":\"%s\",\"status\":\"online\"}", DEVICE_ID);
  // PubSubClient publishes at QoS 0 (retained = true); LWT & subscribe use QoS 1
  mqtt.publish(topicStatus.c_str(), onlinePayload, true);

  if (mqtt.subscribe(topicCmd.c_str(), 1)) {
    Serial.print(F("[MQTT] Subscribed to "));
    Serial.println(topicCmd);
  } else {
    Serial.print(F("[MQTT] Subscribe failed for "));
    Serial.println(topicCmd);
  }
  return true;
}

void publishTelemetry() {
  float temp = 0.0f;
  float hum = 0.0f;
  const char* source = SIMULATION_MODE ? "simulated" : "real";

#if SIMULATION_MODE
  simTemp += ((float)random(-15, 16)) / 100.0f;
  if (simTemp < 1.5f) simTemp = 1.5f;
  if (simTemp > 7.5f) simTemp = 7.5f;
  simHum += ((float)random(-20, 21)) / 100.0f;
  if (simHum < 50.0f) simHum = 50.0f;
  if (simHum > 80.0f) simHum = 80.0f;
  temp = simTemp;
  hum = simHum;
#else
  temp = dht.readTemperature();
  hum = dht.readHumidity();
  if (isnan(temp) || isnan(hum)) {
    Serial.println(F("[DHT] Read failed (NaN) on GPIO 4 - skipping publish"));
    #if ENABLE_OLED
      updateOled(0, 0, false);
    #endif
    return;
  }
#endif

  time_t ts = getValidUnixTimestamp();
  char payload[256];
  if (ts > 0) {
    snprintf(
      payload, sizeof(payload),
      "{\"deviceId\":\"%s\",\"zoneId\":\"%s\",\"timestamp\":%ld,\"source\":\"%s\",\"temperature\":%.2f,\"humidity\":%.2f}",
      DEVICE_ID, ZONE_ID, static_cast<long>(ts), source, temp, hum
    );
  } else {
    // Omit timestamp until NTP syncs so backend assigns server time safely
    snprintf(
      payload, sizeof(payload),
      "{\"deviceId\":\"%s\",\"zoneId\":\"%s\",\"source\":\"%s\",\"temperature\":%.2f,\"humidity\":%.2f}",
      DEVICE_ID, ZONE_ID, source, temp, hum
    );
  }

  bool published = mqtt.publish(topicTelemetry.c_str(), payload);
  if (published) {
    Serial.print(F("[MQTT TX] "));
    Serial.println(payload);
  } else {
    Serial.println(F("[MQTT] Publish failed"));
  }

#if ENABLE_OLED
  updateOled(temp, hum, true);
#endif
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println();
  Serial.println(F("== SUJET 08 :: ESP32 TRACEABILITY =="));

  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  applyLedState(false);

  dht.begin();

#if ENABLE_OLED
  Wire.begin(OLED_SDA_PIN, OLED_SCL_PIN);
  oledReady = display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR);
  if (!oledReady) {
    Serial.println(F("[OLED] Init failed"));
  }
#endif

  // Build MQTT topics from prefix
  String prefix = String(MQTT_PREFIX);
  topicTelemetry = prefix + "/telemetry";
  topicStatus    = prefix + "/status";
  topicCmd       = prefix + "/cmd";

  uint64_t mac = ESP.getEfuseMac();
  mqttClientId = String(DEVICE_ID) + "-" + String(static_cast<uint32_t>(mac & 0xFFFFFFFF), HEX);

#ifdef EMQX_ROOT_CA
  espClient.setCACert(EMQX_ROOT_CA);
  Serial.println(F("[TLS] Using configured EMQX_ROOT_CA"));
#else
  espClient.setInsecure();
  Serial.println(F("[TLS WARN] Using setInsecure() — define EMQX_ROOT_CA in config.h for strict TLS"));
#endif

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(512);

  connectWiFi();
  connectMQTT();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (!mqtt.connected()) {
    connectMQTT();
  }
  mqtt.loop();

  unsigned long nowMs = millis();
  if (mqtt.connected() && (nowMs - lastPublishMs >= PUBLISH_INTERVAL_MS)) {
    lastPublishMs = nowMs;
    publishTelemetry();
  }
}
