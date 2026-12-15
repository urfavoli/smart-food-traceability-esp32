const express = require('express');
const { listAlerts, acknowledgeAlert } = require('../controllers/alertController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken);
router.get('/', listAlerts);
router.patch('/:id/ack', acknowledgeAlert);

module.exports = router;
