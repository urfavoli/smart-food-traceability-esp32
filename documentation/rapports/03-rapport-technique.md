# Rapport Technique — Sujet 08

## 1. Pile Technologique
- **Embarqué** : ESP32, `WiFiClientSecure`, `PubSubClient`, `ArduinoJson`, `DHT22`.
- **Backend** : Node.js, Express, Mongoose, `mqtt`, `jsonwebtoken`, `bcryptjs`, `helmet`, `express-rate-limit`.
- **Base de données** : MongoDB (collection Time Series `telemetry`, index composés et TTL).
- **Frontend** : React 18, Vite, Tailwind CSS, Recharts, `qrcode.react`.

## 2. Sécurité
- Chiffrement TLS sur le port 8883 entre l'ESP32/Backend et EMQX Cloud.
- Authentification par jeton JWT (`Bearer`) et contrôle d'accès par rôle (`ADMIN` / `USER`) et par zone assignée.
- Enregistrement systématique des actions critiques dans `audit_logs`.
