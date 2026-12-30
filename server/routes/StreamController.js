const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const EntitlementService = require('../services/EntitlementService');
const { assetDir } = require('../services/TranscoderService');
const { requireLogin, requireStreamToken } = require('../middleware');
const Asset = require('../models/Asset');
const Usage = require('../models/Usage');

// User and country come from the signed login token, never from the request body.
router.post('/authorize', requireLogin, async (req, res) => {
  try {
    const { assetId } = req.body;
    const result = await EntitlementService.verifyAccess(req.user.userId, assetId, req.user.country);
    if (!result.authorized) {
      return res.status(403).json({ error: 'Access Denied', reason: result.reason });
    }
    return res.json({ status: 'SUCCESS', token: result.streamToken, manifest: result.manifestUrl });
  } catch (err) {
    if (err.message === 'ASSET_NOT_FOUND') return res.status(404).json({ error: err.message });
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:assetId/master.m3u8', requireStreamToken, (req, res) => {
  res.type('application/vnd.apple.mpegurl').send(
    `#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1200000\nindex.m3u8?token=${encodeURIComponent(req.query.token)}\n`);
});

router.get('/:assetId/index.m3u8', requireStreamToken, (req, res, next) => {
  fs.readFile(path.join(assetDir(req.params.assetId), 'index.m3u8'), 'utf8', (err, text) => {
    if (err) return next(err);
    return res.type('application/vnd.apple.mpegurl')
      .send(text.replace('URI="key"', `URI="key?token=${encodeURIComponent(req.query.token)}"`));
  });
});

// Key distribution: the content key is released only to a valid stream token.
router.get('/:assetId/key', requireStreamToken, async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ asset_id: req.params.assetId }).select('+drm_key');
    if (!asset || asset.drm_key_id !== req.stream.keyId) return res.sendStatus(404);
    return res.set('Cache-Control', 'no-store').type('application/octet-stream').send(asset.drm_key);
  } catch (err) { return next(err); }
});

// Segments are AES-encrypted, so they are useless without the key above.
router.get('/:assetId/:segment', (req, res) => {
  const { assetId, segment } = req.params;
  if (!/^[A-Z]+-\d+$/.test(assetId) || !/^seg\d+\.ts$/.test(segment)) return res.sendStatus(404);
  return res.type('video/mp2t').sendFile(path.join(assetDir(assetId), segment));
});

// The player calls this every 5 seconds while playing; at most one count per 5 seconds per user.
const lastBeat = new Map();
router.post('/heartbeat', requireLogin, async (req, res, next) => {
  try {
    const asset = await Asset.findOne({ asset_id: String(req.body.assetId) });
    if (!asset) return res.sendStatus(404);
    const access = await EntitlementService.verifyAccess(req.user.userId, asset.asset_id, req.user.country);
    if (!access.authorized) return res.sendStatus(403);
    if (Date.now() - (lastBeat.get(req.user.userId) || 0) >= 4500) {
      lastBeat.set(req.user.userId, Date.now());
      await Usage.updateOne(
        { asset_id: asset.asset_id, period: new Date().toISOString().slice(0, 7) },
        { $inc: { seconds: 5 }, $setOnInsert: { creator: asset.creator } },
        { upsert: true },
      );
    }
    return res.sendStatus(204);
  } catch (err) { return next(err); }
});

module.exports = router;
