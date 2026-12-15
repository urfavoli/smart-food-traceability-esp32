const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');

async function listAlerts(req, res) {
  const filter = req.user.role === 'ADMIN' ? {} : { zoneId: { $in: req.user.assignedZones } };
  if (req.query.acknowledged !== undefined) {
    filter.acknowledged = req.query.acknowledged === 'true';
  }
  const alerts = await Alert.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json(alerts);
}

async function acknowledgeAlert(req, res) {
  const alert = await Alert.findByIdAndUpdate(req.params.id, { acknowledged: true }, { new: true });
  if (!alert) return res.status(404).json({ error: 'Alerte introuvable' });
  res.json(alert);
}

async function listAuditLogs(req, res) {
  const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(200);
  res.json(logs);
}

module.exports = { listAlerts, acknowledgeAlert, listAuditLogs };
