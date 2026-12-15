# smart-project — Système de Traçabilité Alimentaire (Sujet 08)

Plateforme IoT de suivi de la chaîne du froid et de traçabilité des lots alimentaires (ESP32 + EMQX Cloud TLS + Node.js/Express + MongoDB + React).

## Prérequis

- Node.js 18+
- MongoDB (local ou Atlas)
- Compte EMQX Cloud Serverless (port TLS `8883`)

## Installation & Lancement

### 1. Backend & Base de données

```bash
cd backend
cp .env.example .env
# Renseigner MONGODB_URI, JWT_SECRET, MQTT_BROKER_URL, MQTT_USER, MQTT_PASS dans .env
npm install
npm run seed
npm run dev
```

Comptes créés par `npm run seed` :
- **Admin** : `admin@uae.ac.ma` / `Admin@2026!`
- **Opérateur** : `operateur@uae.ac.ma` / `User@2026!`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

L'interface est accessible sur `http://localhost:5173`.

### 3. ESP32

1. Copier `esp32/config/config.example.h` vers `esp32/config/config.h`.
2. Renseigner les identifiants Wi-Fi et EMQX Cloud.
3. Téléverser `esp32/src/main.ino` via Arduino IDE / PlatformIO ou tester dans Wokwi.
