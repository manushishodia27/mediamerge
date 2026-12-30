const router = require('express').Router();
const RoyaltyLedger = require('../models/RoyaltyLedger');
const { settle } = require('../services/RoyaltyService');
const { requireLogin, requireAdmin } = require('../middleware');

router.use(requireLogin, requireAdmin);

router.get('/', async (req, res, next) => {
  try { res.json(await RoyaltyLedger.find().sort({ period: -1 }).lean()); } catch (err) { next(err); }
});

router.post('/settle', async (req, res, next) => {
  const { period, pool } = req.body;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || !(Number(pool) > 0)) {
    return res.status(400).json({ error: 'period (YYYY-MM) and a positive pool are required' });
  }
  try {
    return res.json(await settle(period, Number(pool)));
  } catch (err) {
    if (err.message === 'NO_USAGE_FOR_PERIOD') return res.status(404).json({ error: err.message });
    return next(err);
  }
});

module.exports = router;
