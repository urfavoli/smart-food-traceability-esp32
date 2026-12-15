# Diagrammes d'Architecture et UML — Sujet 08

## 1. Diagramme de Cas d'Utilisation (`ADMIN` vs `USER`)

```mermaid
flowchart LR
  USER["Opérateur (USER)"]
  ADMIN["Administrateur Qualité (ADMIN)"]

  USER --> UC1["Consulter télémétrie & alertes de ses zones"]
  USER --> UC2["Créer un lot et ajouter une étape"]
  USER --> UC3["Imprimer la fiche qualité (QR Code)"]

  ADMIN --> UC1
  ADMIN --> UC2
  ADMIN --> UC3
  ADMIN --> UC4["Déclencher un rappel de lot (BLOQUE + LED)"]
  ADMIN --> UC5["Gérer les utilisateurs et seuils capteurs"]
  ADMIN --> UC6["Consulter le journal d'audit"]
```

## 2. Architecture 5 Couches

```mermaid
flowchart TB
  L1["1. Couche Physique : ESP32, DHT22 (GPIO 4), LEDs (GPIO 25/26)"]
  L2["2. Couche Transport : Wi-Fi + MQTT over TLS (Port 8883, EMQX Cloud)"]
  L3["3. Couche Traitement : Node.js / Express + telemetryWorker"]
  L4["4. Couche Persistance : MongoDB (Time Series telemetry + collections)"]
  L5["5. Couche Présentation : React + Tailwind + Recharts + Fiche Qualité"]

  L1 --> L2 --> L3 --> L4
  L3 --> L5
```

## 3. Séquence : Flux de Télémétrie (`ESP32 -> EMQX -> Backend -> MongoDB -> Alerte`)

```mermaid
sequenceDiagram
  participant ESP as ESP32
  participant EMQX as EMQX Cloud (TLS 8883)
  participant API as Backend telemetryWorker
  participant DB as MongoDB

  ESP->>EMQX: PUBLISH telemetry (temp, hum, timestamp)
  EMQX->>API: Forward message
  API->>DB: Insert Time Series telemetry
  API->>DB: Find active batches in zoneId
  alt Température hors seuil
    API->>DB: Update batch status = ANOMALIE & Create Alert
    API->>EMQX: PUBLISH cmd {action: SET_ALERT, state: true}
    EMQX->>ESP: Forward cmd -> Red LED ON
  end
```

## 4. Séquence : Commande à Distance (`React -> Express -> EMQX -> ESP32`)

```mermaid
sequenceDiagram
  participant UI as React Dashboard
  participant API as Express API
  participant EMQX as EMQX Cloud (TLS 8883)
  participant ESP as ESP32

  UI->>API: POST /api/devices/:id/command {state: true}
  API->>API: Verify JWT & Zone Access + Write AuditLog
  API->>EMQX: PUBLISH cmd {action: SET_ALERT, state: true}
  EMQX->>ESP: Forward cmd -> Red LED ON / Green LED OFF
  API-->>UI: 200 OK
```

## 5. Diagramme de Classes UML

```mermaid
classDiagram
  class User {
    +String name
    +String email
    +String role
    +String[] assignedZones
  }
  class Device {
    +String deviceId
    +String zoneId
    +String status
    +Date lastSeen
  }
  class Batch {
    +String batchCode
    +String productName
    +Number quantityKg
    +String status
    +Step[] steps
  }
  class Telemetry {
    +Date timestamp
    +Number temperature
    +Number humidity
  }
  class Alert {
    +String type
    +String message
    +Boolean acknowledged
  }
  User "1" --> "*" Batch : responsable
  Device "1" --> "*" Telemetry : produit
  Batch "1" --> "*" Alert : génère
```

## 6. Schéma des Collections & Index MongoDB

```mermaid
erDiagram
  TELEMETRY {
    date timestamp
    object metadata
    number temperature
    number humidity
  }
  BATCHES {
    string batchCode UK
    string status
    string currentZoneId
    array steps
  }
  DEVICES {
    string deviceId UK
    string zoneId
    string status
  }
  USERS {
    string email UK
    string role
    array assignedZones
  }
```
