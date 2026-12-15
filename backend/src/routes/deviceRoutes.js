const express = require('express');
const { listDevices, createDevice, updateThresholds, sendCommand } = require('../controllers/deviceController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);
router.get('/', listDevices);
router.post('/', requireRole('ADMIN'), requireFields(['deviceId', 'name', 'zoneId']), createDevice);
router.patch('/:id/thresholds', requireRole('ADMIN'), updateThresholds);
router.post('/:id/command', sendCommand);

module.exports = router;
