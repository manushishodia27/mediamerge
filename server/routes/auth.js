const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const config = require('../config');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, skipSuccessfulRequests: true });

router.post('/login', limiter, async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const profile = { userId: user.id, email: user.email, role: user.role, country: user.country };
    const token = jwt.sign(profile, config.jwtSecret, { expiresIn: '4h', audience: 'session' });
    return res.json({ token, user: profile });
  } catch (err) { return next(err); }
});

module.exports = router;
