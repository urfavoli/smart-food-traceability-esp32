# Documentation Base de Données — Sujet 08

## Choix de modélisation

### 1. Imbrication (`steps` dans `batches`) vs Référencement (`telemetry`)
- Les étapes de traçabilité (`steps`) d'un lot alimentaire sont **imbriquées** directement dans le document `batches`. Un lot comporte typiquement 3 à 10 étapes : l'imbrication permet de charger la fiche qualité complète (`BatchPassportPage`) en une seule lecture atomique.
- Les mesures environnementales (`telemetry`) sont **référencées** dans une collection Time Series dédiée. À raison d'une mesure toutes les 5 secondes (~17 280 points/jour/capteur), l'imbrication dépasserait rapidement la limite BSON de 16 Mo.

### 2. Collection Time Series et TTL
L'utilisation d'une collection Time Series avec `granularity: "seconds"` compresse automatiquement les mesures par blocs temporels et réduit l'empreinte disque. L'index TTL de 30 jours (`2592000` secondes) purge les données brutes anciennes sans intervention manuelle.

### 3. Pipelines d'agrégation (`GET /api/analytics/zone-stats`)
Les statistiques par zone utilisent un pipeline MongoDB en trois étapes :
1. `$match` : filtre sur `metadata.zoneId` et la fenêtre temporelle `[from, to]`.
2. `$group` : calcule `minTemp`, `maxTemp`, `avgTemp` et le nombre total de mesures.
3. `$bucket` : répartit les températures par intervalles (`[-10, 0, 4, 8, 15, 50]`) pour visualiser la distribution thermique de la chambre froide.
