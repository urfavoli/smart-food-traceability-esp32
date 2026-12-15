const express = require('express');
const { listAuditLogs } = require('../controllers/alertController');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, requireRole('ADMIN'), listAuditLogs);

module.exports = router;
