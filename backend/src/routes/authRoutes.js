const express = require('express');
const { login, register, me, updatePreferences } = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();

router.post('/login', requireFields(['email', 'password']), login);
router.post('/register', requireFields(['name', 'email', 'password']), register);
router.get('/me', verifyToken, me);
router.patch('/preferences', verifyToken, updatePreferences);

module.exports = router;
