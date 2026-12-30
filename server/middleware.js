const jwt = require('jsonwebtoken');
const config = require('./config');

// Login tokens and 60-second stream tokens have different audiences, so neither works as the other.
function requireLogin(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    req.user = jwt.verify(token, config.jwtSecret, { audience: 'session', algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Login required' });
  }
}

const requireAdmin = (req, res, next) => (req.user.role === 'admin'
  ? next() : res.status(403).json({ error: 'Admin only' }));

function requireStreamToken(req, res, next) {
  try {
    const claims = jwt.verify(String(req.query.token || ''), config.jwtSecret,
      { audience: 'stream', algorithms: ['HS256'] });
    if (claims.assetId !== req.params.assetId) throw new Error('wrong asset');
    req.stream = claims;
    next();
  } catch {
    res.status(401).json({ error: 'Stream token invalid or expired' });
  }
}

module.exports = { requireLogin, requireAdmin, requireStreamToken };
