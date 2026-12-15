const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../backend/src/models/User');
const Device = require('../backend/src/models/Device');
const Batch = require('../backend/src/models/Batch');
const Alert = require('../backend/src/models/Alert');
const AuditLog = require('../backend/src/models/AuditLog');

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_food_traceability';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB:', uri);

  const db = mongoose.connection.db;

  // Create Time Series collection for telemetry if it does not exist
  const collections = await db.listCollections({ name: 'telemetry' }).toArray();
  if (collections.length === 0) {
    await db.createCollection('telemetry', {
      timeseries: {
        timeField: 'timestamp',
        metaField: 'metadata',
        granularity: 'seconds',
      },
      expireAfterSeconds: 2592000, // 30 days TTL
    });
    console.log('Created Time Series collection: telemetry');
  }

  const telemetryCol = db.collection('telemetry');
  await telemetryCol.createIndex({ 'metadata.zoneId': 1, timestamp: -1 });

  // Ensure indexes on standard collections
  await User.init();
  await Device.init();
  await Batch.init();
  await Alert.init();
  await AuditLog.init();

  // Clear existing seed data
  await Promise.all([
    User.deleteMany({}),
    Device.deleteMany({}),
    Batch.deleteMany({}),
    Alert.deleteMany({}),
    AuditLog.deleteMany({}),
    telemetryCol.deleteMany({}),
  ]);

  const adminHash = await bcrypt.hash('Admin@2026!', 10);
  const userHash = await bcrypt.hash('User@2026!', 10);

  const admin = await User.create({
    name: 'Administrateur Qualité',
    email: 'admin@uae.ac.ma',
    passwordHash: adminHash,
    role: 'ADMIN',
    assignedZones: ['ZONE-CHAMBRE-FROIDE', 'ZONE-EXPEDITION'],
    preferences: { tempUnit: 'C', alertsEnabled: true },
  });

  const operator = await User.create({
    name: 'Opérateur Chambre Froide',
    email: 'operateur@uae.ac.ma',
    passwordHash: userHash,
    role: 'USER',
    assignedZones: ['ZONE-CHAMBRE-FROIDE'],
    preferences: { tempUnit: 'C', alertsEnabled: true },
  });

  await Device.create({
    deviceId: 'ESP32-ZONE-FROID-01',
    name: 'Capteur Chambre Froide 01',
    zoneId: 'ZONE-CHAMBRE-FROIDE',
    status: 'online',
    lastSeen: new Date(),
    lastSource: 'simulated',
    thresholds: { minTemp: 0, maxTemp: 6, maxHumidity: 80 },
  });

  const now = Date.now();
  await Batch.create([
    {
      batchCode: 'LOT-2026-001',
      productName: 'Lait Pasteurisé',
      quantityKg: 450,
      status: 'EN_COURS',
      currentZoneId: 'ZONE-CHAMBRE-FROIDE',
      thresholds: { minTemp: 2, maxTemp: 6 },
      steps: [
        {
          stepName: 'Réception & Contrôle Initial',
          zoneId: 'ZONE-RECEPTION',
          responsibleUserId: admin._id,
          responsibleName: admin.name,
          enteredAt: new Date(now - 6 * 3600 * 1000),
          exitedAt: new Date(now - 5 * 3600 * 1000),
          status: 'CONFORME',
          notes: 'Température à réception : 3.8°C.',
        },
        {
          stepName: 'Stockage Chambre Froide',
          zoneId: 'ZONE-CHAMBRE-FROIDE',
          responsibleUserId: operator._id,
          responsibleName: operator.name,
          enteredAt: new Date(now - 5 * 3600 * 1000),
          status: 'EN_COURS',
          notes: 'Surveillance continue par ESP32-ZONE-FROID-01.',
        },
      ],
    },
    {
      batchCode: 'LOT-2026-002',
      productName: 'Filets de Volaille',
      quantityKg: 280,
      status: 'CONFORME',
      currentZoneId: 'ZONE-CHAMBRE-FROIDE',
      thresholds: { minTemp: 0, maxTemp: 4 },
      steps: [
        {
          stepName: 'Conditionnement',
          zoneId: 'ZONE-ATELIER',
          responsibleUserId: operator._id,
          responsibleName: operator.name,
          enteredAt: new Date(now - 24 * 3600 * 1000),
          exitedAt: new Date(now - 20 * 3600 * 1000),
          status: 'CONFORME',
          notes: 'Lot scellé et étiqueté.',
        },
        {
          stepName: 'Stockage Froid Positif',
          zoneId: 'ZONE-CHAMBRE-FROIDE',
          responsibleUserId: operator._id,
          responsibleName: operator.name,
          enteredAt: new Date(now - 20 * 3600 * 1000),
          exitedAt: new Date(now - 2 * 3600 * 1000),
          status: 'CONFORME',
          notes: 'Chaîne du froid respectée (moyenne 2.9°C).',
        },
      ],
    },
  ]);

  // Seed 24 historical telemetry points (every 15 minutes over last 6 hours)
  const telemetryDocs = [];
  for (let i = 24; i >= 0; i--) {
    const ts = new Date(now - i * 15 * 60 * 1000);
    const temp = Number((3.8 + Math.sin(i / 3) * 0.9).toFixed(2));
    const hum = Number((64 + Math.cos(i / 4) * 3).toFixed(1));
    telemetryDocs.push({
      timestamp: ts,
      metadata: {
        deviceId: 'ESP32-ZONE-FROID-01',
        zoneId: 'ZONE-CHAMBRE-FROIDE',
        batchCode: 'LOT-2026-001',
        source: 'simulated',
      },
      temperature: temp,
      humidity: hum,
    });
  }
  await telemetryCol.insertMany(telemetryDocs);

  await AuditLog.create({
    actorId: admin._id,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: 'SEED_DATABASE',
    targetType: 'SYSTEM',
    targetId: 'smart_food_traceability',
    details: 'Initialisation de la base de données avec comptes, capteur et lots de démonstration.',
    timestamp: new Date(),
  });

  console.log('Seed completed successfully.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
