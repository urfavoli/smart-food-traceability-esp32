const Batch = require('../models/Batch');
const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');
const { getMQTTClient } = require('../config/mqtt');
const { checkZoneAccess } = require('../middleware/auth');

async function listBatches(req, res) {
  const filter = req.user.role === 'ADMIN' ? {} : { currentZoneId: { $in: req.user.assignedZones } };
  if (req.query.status) filter.status = req.query.status;
  const batches = await Batch.find(filter).sort({ updatedAt: -1 });
  res.json(batches);
}

async function getBatch(req, res) {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });
  if (!checkZoneAccess(req.user, batch.currentZoneId)) {
    return res.status(403).json({ error: 'Accès refusé à ce lot' });
  }
  res.json(batch);
}

async function createBatch(req, res) {
  const { batchCode, productName, quantityKg, currentZoneId, thresholds } = req.body;
  if (!checkZoneAccess(req.user, currentZoneId)) {
    return res.status(403).json({ error: 'Zone non autorisée pour cet opérateur' });
  }

  const existing = await Batch.findOne({ batchCode });
  if (existing) return res.status(409).json({ error: 'Code lot déjà existant' });

  const batch = await Batch.create({
    batchCode,
    productName,
    quantityKg,
    currentZoneId,
    thresholds: thresholds || { minTemp: 0, maxTemp: 6 },
    steps: [
      {
        stepName: 'Création & Prise en charge',
        zoneId: currentZoneId,
        responsibleUserId: req.user._id,
        responsibleName: req.user.name,
        enteredAt: new Date(),
        status: 'EN_COURS',
        notes: 'Lot enregistré dans le système.',
      },
    ],
  });

  res.status(201).json(batch);
}

async function updateBatch(req, res) {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });
  if (!checkZoneAccess(req.user, batch.currentZoneId)) {
    return res.status(403).json({ error: 'Accès refusé à ce lot' });
  }

  const { productName, quantityKg, thresholds } = req.body;
  if (productName) batch.productName = productName;
  if (quantityKg !== undefined) batch.quantityKg = quantityKg;
  if (thresholds) batch.thresholds = thresholds;

  await batch.save();
  res.json(batch);
}

async function deleteBatch(req, res) {
  const batch = await Batch.findByIdAndDelete(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });
  res.json({ message: 'Lot supprimé' });
}

async function addStep(req, res) {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });
  if (!checkZoneAccess(req.user, batch.currentZoneId)) {
    return res.status(403).json({ error: 'Accès refusé à ce lot' });
  }

  const { stepName, zoneId, notes } = req.body;
  if (batch.steps.length > 0) {
    const lastStep = batch.steps[batch.steps.length - 1];
    if (!lastStep.exitedAt) {
      lastStep.exitedAt = new Date();
      if (lastStep.status === 'EN_COURS') lastStep.status = 'CONFORME';
    }
  }

  batch.currentZoneId = zoneId || batch.currentZoneId;
  batch.steps.push({
    stepName,
    zoneId: batch.currentZoneId,
    responsibleUserId: req.user._id,
    responsibleName: req.user.name,
    enteredAt: new Date(),
    status: 'EN_COURS',
    notes: notes || '',
  });

  await batch.save();
  res.status(201).json(batch);
}

async function validateBatch(req, res) {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });
  if (!checkZoneAccess(req.user, batch.currentZoneId)) {
    return res.status(403).json({ error: 'Accès refusé à ce lot' });
  }

  batch.status = 'CONFORME';
  if (batch.steps.length > 0) {
    const lastStep = batch.steps[batch.steps.length - 1];
    lastStep.exitedAt = lastStep.exitedAt || new Date();
    lastStep.status = 'CONFORME';
  }
  await batch.save();
  res.json(batch);
}

async function recallBatch(req, res) {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lot introuvable' });

  const reason = req.body.reason || 'Rappel qualité déclenché par l\'administration';
  batch.status = 'BLOQUE';
  batch.recallReason = reason;
  batch.recalledAt = new Date();
  if (batch.steps.length > 0) {
    batch.steps[batch.steps.length - 1].status = 'BLOQUE';
  }
  await batch.save();

  await Alert.create({
    deviceId: 'ESP32-ZONE-FROID-01',
    zoneId: batch.currentZoneId,
    batchCode: batch.batchCode,
    type: 'BATCH_RECALL',
    message: `RAPPEL DE LOT ${batch.batchCode} : ${reason}`,
  });

  const client = getMQTTClient();
  const prefix = process.env.MQTT_PREFIX || 'kit-esp32/08/A/team08';
  if (client && client.connected) {
    client.publish(
      `${prefix}/cmd`,
      JSON.stringify({
        action: 'SET_ALERT',
        state: true,
        batchCode: batch.batchCode,
        reason: 'BATCH_RECALL',
      }),
      { qos: 1 }
    );
  }

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'RECALL_BATCH',
    targetType: 'BATCH',
    targetId: batch.batchCode,
    details: reason,
  });

  res.json(batch);
}

module.exports = {
  listBatches,
  getBatch,
  createBatch,
  updateBatch,
  deleteBatch,
  addStep,
  validateBatch,
  recallBatch,
};
