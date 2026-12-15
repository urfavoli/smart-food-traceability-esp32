const Device = require('../models/Device');
const AuditLog = require('../models/AuditLog');
const { getMQTTClient } = require('../config/mqtt');
const { checkZoneAccess } = require('../middleware/auth');

async function listDevices(req, res) {
  const filter = req.user.role === 'ADMIN' ? {} : { zoneId: { $in: req.user.assignedZones } };
  const devices = await Device.find(filter).sort({ createdAt: -1 });
  res.json(devices);
}

async function createDevice(req, res) {
  const { deviceId, name, zoneId, thresholds } = req.body;
  const existing = await Device.findOne({ deviceId });
  if (existing) return res.status(409).json({ error: 'Capteur déjà enregistré' });

  const device = await Device.create({ deviceId, name, zoneId, thresholds });
  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'CREATE_DEVICE',
    targetType: 'DEVICE',
    targetId: device.deviceId,
    details: `Enregistrement du capteur ${device.deviceId} en zone ${device.zoneId}`,
  });

  res.status(201).json(device);
}

async function updateThresholds(req, res) {
  const { minTemp, maxTemp, maxHumidity } = req.body;
  const device = await Device.findByIdAndUpdate(
    req.params.id,
    { $set: { thresholds: { minTemp, maxTemp, maxHumidity } } },
    { new: true }
  );
  if (!device) return res.status(404).json({ error: 'Capteur introuvable' });

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'UPDATE_THRESHOLDS',
    targetType: 'DEVICE',
    targetId: device.deviceId,
    details: `Seuils mis à jour : [${minTemp}°C, ${maxTemp}°C], Humidité max ${maxHumidity}%`,
  });

  res.json(device);
}

async function sendCommand(req, res) {
  const device = await Device.findById(req.params.id);
  if (!device) return res.status(404).json({ error: 'Capteur introuvable' });
  if (!checkZoneAccess(req.user, device.zoneId)) {
    return res.status(403).json({ error: 'Accès refusé à cette zone' });
  }

  const state = Boolean(req.body.state);
  const batchCode = req.body.batchCode || 'TEST-MANUEL';
  const reason = req.body.reason || (state ? 'MANUAL_ALERT' : 'MANUAL_RESET');

  const client = getMQTTClient();
  const prefix = process.env.MQTT_PREFIX || 'kit-esp32/08/A/team08';
  const payload = JSON.stringify({ action: 'SET_ALERT', state, batchCode, reason });

  if (client && client.connected) {
    client.publish(`${prefix}/cmd`, payload, { qos: 1 });
  }

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'SEND_MQTT_COMMAND',
    targetType: 'DEVICE',
    targetId: device.deviceId,
    details: `Commande LED alerte=${state} (${reason})`,
  });

  res.json({ message: 'Commande envoyée', topic: `${prefix}/cmd`, payload: JSON.parse(payload) });
}

module.exports = { listDevices, createDevice, updateThresholds, sendCommand };
