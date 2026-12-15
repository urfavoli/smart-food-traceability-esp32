const express = require('express');
const { getTelemetry, getZoneStats } = require('../controllers/telemetryController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken);
router.get('/telemetry', getTelemetry);
router.get('/analytics/zone-stats', getZoneStats);

module.exports = router;
