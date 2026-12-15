const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ error: 'Identifiants invalides' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Identifiants invalides' });
  }

  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      assignedZones: user.assignedZones,
      preferences: user.preferences,
    },
  });
}

async function register(req, res) {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cet email' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  // Public registration always forces USER role
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'USER',
    assignedZones: ['ZONE-CHAMBRE-FROIDE'],
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      assignedZones: user.assignedZones,
      preferences: user.preferences,
    },
  });
}

async function me(req, res) {
  res.json({ user: req.user });
}

async function updatePreferences(req, res) {
  const { tempUnit, alertsEnabled } = req.body;
  const updates = {};
  if (tempUnit && ['C', 'F'].includes(tempUnit)) updates['preferences.tempUnit'] = tempUnit;
  if (typeof alertsEnabled === 'boolean') updates['preferences.alertsEnabled'] = alertsEnabled;

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true }).select('-passwordHash');
  res.json({ user });
}

module.exports = { login, register, me, updatePreferences };
