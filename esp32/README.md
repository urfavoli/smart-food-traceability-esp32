# ESP32 Firmware — Smart Food Traceability (Sujet 08)

## Pinout Mapping

| Component | GPIO | Notes |
| --- | --- | --- |
| Green LED | GPIO 25 | Normal state indicator |
| Red LED | GPIO 26 | Alert state indicator |
| DHT22 | GPIO 4 | Temperature & humidity sensor |
| I2C OLED (Optional) | SDA 21 / SCL 22 | Enabled when `ENABLE_OLED` is `true` |

## Configuration & `SIMULATION_MODE`

Copy `esp32/config/config.example.h` to `esp32/config/config.h` and fill in your Wi-Fi and EMQX Cloud Serverless credentials.

- `SIMULATION_MODE true`: Generates simulated temperature and humidity values and publishes payloads with `"source": "simulated"`.
- `SIMULATION_MODE false`: Reads measurements from the physical DHT22 sensor on GPIO 4 and publishes payloads with `"source": "real"`.

## MQTT Contract (EMQX Cloud Serverless over TLS, Port 8883)

All topics share the prefix:

```
kit-esp32/08/<TEAM_GROUP>/<TEAM_ID>/
```

### 1. `telemetry` (QoS 1)

Published periodically by the ESP32 with sensor readings:

```json
{
  "deviceId": "ESP32-ZONE-FROID-01",
  "zoneId": "ZONE-CHAMBRE-FROIDE",
  "timestamp": 1734210000,
  "source": "simulated",
  "temperature": 4.2,
  "humidity": 65.0
}
```

### 2. `status` (QoS 1, Retained: `true`)

- **On connect**:
  ```json
  {
    "deviceId": "ESP32-ZONE-FROID-01",
    "status": "online"
  }
  ```
- **Last Will and Testament (LWT)**:
  ```json
  {
    "deviceId": "ESP32-ZONE-FROID-01",
    "status": "offline"
  }
  ```

### 3. `cmd` (QoS 1)

Subscribed by the ESP32 to receive alert commands from the backend:

```json
{
  "action": "SET_ALERT",
  "state": true,
  "batchCode": "LOT-2026-001",
  "reason": "TEMP_EXCEEDED"
}
```

- When `state` is `true`: turns **Red LED ON** (GPIO 26) and **Green LED OFF** (GPIO 25).
- When `state` is `false`: turns **Red LED OFF** (GPIO 26) and **Green LED ON** (GPIO 25).
