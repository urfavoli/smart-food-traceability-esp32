# Rapport Conceptuel — Sujet 08

## 1. Architecture Logicielle
L'architecture repose sur cinq couches découplées : acquisition matérielle (ESP32), transport sécurisé (MQTT over TLS 8883), traitement événementiel et API REST (Node.js/Express), persistance (MongoDB Time Series) et visualisation (React).

## 2. Modélisation des Données
- **Imbrication** : les étapes (`steps`) sont stockées dans le document `Batch` pour charger la fiche qualité en une seule requête.
- **Référencement Time Series** : les mesures environnementales sont stockées dans la collection `telemetry` avec une granularité à la seconde et une rétention TTL de 30 jours.
