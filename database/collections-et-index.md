# Collections et Index MongoDB

## 1. Collection `telemetry` (Time Series)

- **Type** : MongoDB Time Series Collection (`timeField: "timestamp"`, `metaField: "metadata"`, `granularity: "seconds"`).
- **Rétention (TTL)** : `expireAfterSeconds: 2592000` (30 jours).
- **Index** :
  - `{ "metadata.zoneId": 1, "timestamp": -1 }` : accélère les requêtes de séries temporelles par zone et plage de dates.

## 2. Collection `users`

- `{ "email": 1 }` (`unique: true`) : authentification rapide et unicité des comptes.

## 3. Collection `devices`

- `{ "deviceId": 1 }` (`unique: true`) : résolution directe des messages MQTT entrants.

## 4. Collection `batches`

- `{ "batchCode": 1 }` (`unique: true`) : recherche par code lot et génération de fiche qualité.
- `{ "status": 1, "currentZoneId": 1 }` : utilisé par `telemetryWorker` pour identifier les lots actifs (`EN_COURS`) dans une zone donnée lors de l'évaluation des seuils.

## 5. Collection `alerts`

- `{ "createdAt": -1 }` : tri chronologique décroissant du journal d'alertes.

## 6. Collection `audit_logs`

- `{ "timestamp": -1 }` : consultation chronologique des actions d'administration et de rappel de lot.
