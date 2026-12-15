const express = require('express');
const { listUsers, createUser, updateUserRole, deleteUser } = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken, requireRole('ADMIN'));
router.get('/', listUsers);
router.post('/', requireFields(['name', 'email', 'password']), createUser);
router.patch('/:id/role', updateUserRole);
router.delete('/:id', deleteUser);

module.exports = router;
