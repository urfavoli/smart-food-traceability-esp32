const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

async function listUsers(req, res) {
  const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
  res.json(users);
}

async function createUser(req, res) {
  const { name, email, password, role, assignedZones } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'Email déjà utilisé' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: role === 'ADMIN' ? 'ADMIN' : 'USER',
    assignedZones: Array.isArray(assignedZones) ? assignedZones : [],
  });

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'CREATE_USER',
    targetType: 'USER',
    targetId: user._id.toString(),
    details: `Création du compte ${user.email} (${user.role})`,
  });

  res.status(201).json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    assignedZones: user.assignedZones,
  });
}

async function updateUserRole(req, res) {
  const { role, assignedZones } = req.body;
  const updates = {};
  if (role && ['ADMIN', 'USER'].includes(role)) updates.role = role;
  if (Array.isArray(assignedZones)) updates.assignedZones = assignedZones;

  const user = await User.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true }).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'UPDATE_USER_ROLE',
    targetType: 'USER',
    targetId: user._id.toString(),
    details: `Mise à jour rôle/zones de ${user.email} -> ${user.role}`,
  });

  res.json(user);
}

async function deleteUser(req, res) {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

  await AuditLog.create({
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    action: 'DELETE_USER',
    targetType: 'USER',
    targetId: req.params.id,
    details: `Suppression du compte ${user.email}`,
  });

  res.json({ message: 'Utilisateur supprimé' });
}

module.exports = { listUsers, createUser, updateUserRole, deleteUser };
