# Rapport Fonctionnel — Sujet 08 : Traçabilité Alimentaire

## 1. Contexte et Objectif
Le système assure le suivi continu de la chaîne du froid pour des lots alimentaires stockés en chambre froide. Il associe un nœud capteur ESP32, un courtier MQTT sécurisé (EMQX Cloud TLS), une API Node.js/MongoDB et une interface web React.

## 2. Rôles et Permissions
- **Opérateur (`USER`)** : consulte les mesures et alertes de ses zones assignées, enregistre de nouveaux lots, ajoute des étapes de traçabilité et imprime la fiche qualité.
- **Administrateur Qualité (`ADMIN`)** : gère les comptes opérateurs, configure les seuils critiques des capteurs, consulte le journal d'audit et déclenche les rappels de lot (`BLOQUE`).

## 3. Règles Métier Principales
- Toute mesure de température dépassant les seuils `[minTemp, maxTemp]` d'un lot `EN_COURS` fait passer le lot au statut `ANOMALIE`, génère une alerte et active la LED rouge sur l'ESP32.
- Un rappel de lot (`POST /api/batches/:id/recall`) bloque le lot, enregistre le motif dans le journal d'audit et active l'alarme visuelle sur le terrain.
