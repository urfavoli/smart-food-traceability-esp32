const express = require('express');
const {
  listBatches,
  getBatch,
  createBatch,
  updateBatch,
  deleteBatch,
  addStep,
  validateBatch,
  recallBatch,
} = require('../controllers/batchController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);
router.get('/', listBatches);
router.get('/:id', getBatch);
router.post('/', requireFields(['batchCode', 'productName', 'quantityKg', 'currentZoneId']), createBatch);
router.patch('/:id', updateBatch);
router.delete('/:id', requireRole('ADMIN'), deleteBatch);
router.post('/:id/steps', requireFields(['stepName']), addStep);
router.post('/:id/validate', validateBatch);
router.post('/:id/recall', requireRole('ADMIN'), recallBatch);

module.exports = router;
