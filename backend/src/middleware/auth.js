const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Jeton d\'authentification manquant' });
  }

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Jeton invalide ou expiré' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Accès refusé : privilèges insuffisants' });
    }
    next();
  };
}

function checkZoneAccess(user, zoneId) {
  if (user.role === 'ADMIN') return true;
  return Array.isArray(user.assignedZones) && user.assignedZones.includes(zoneId);
}

module.exports = { verifyToken, requireRole, checkZoneAccess };
