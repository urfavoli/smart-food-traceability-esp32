#ifndef CONFIG_H
#define CONFIG_H

// ============================================================
// Copy this file to esp32/config/config.h and fill in values.
// config.h is gitignored — never commit real credentials.
// ============================================================

// Wi-Fi (ESP32 requires 2.4 GHz network)
#define WIFI_SSID       "YOUR_2_4GHZ_WIFI_SSID"
#define WIFI_PASSWORD   "YOUR_WIFI_PASSWORD"

// EMQX Cloud Serverless (TLS port 8883)
#define MQTT_HOST       "z6df960d.aka.eu-central-1.emqxsl.com"
#define MQTT_PORT       8883
#define MQTT_USER       "YOUR_ESP32_MQTT_USER"
#define MQTT_PASS       "YOUR_ESP32_MQTT_PASS"

// Topic prefix & device identity (must match backend/.env and seed.js)
#define MQTT_PREFIX     "kit-esp32/08/A/team08"
#define DEVICE_ID       "ESP32-ZONE-FROID-01"
#define ZONE_ID         "ZONE-CHAMBRE-FROIDE"

// Runtime options
#define SIMULATION_MODE     false   // false = real DHT22 on GPIO 4, true = simulated values
#define ENABLE_OLED         false   // true = SSD1306 I2C OLED (SDA 21 / SCL 22)
#define PUBLISH_INTERVAL_MS 5000    // Publish every 5s (5000-10000 ms recommended)

// Optional: Define EMQX_ROOT_CA PEM string for strict TLS cert verification.
// If left undefined, the firmware falls back to setInsecure() with a Serial warning.
/*
static const char EMQX_ROOT_CA[] PROGMEM = R"EOF(
-----BEGIN CERTIFICATE-----
PASTE_DIGICERT_GLOBAL_ROOT_G2_OR_EMQX_CA_HERE
-----END CERTIFICATE-----
)EOF";
*/

#endif // CONFIG_H
