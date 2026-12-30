const os = require('os');
const fs = require('fs');
const router = require('express').Router();
const multer = require('multer');
const Asset = require('../models/Asset');
const { toEncryptedHls, assetDir } = require('../services/TranscoderService');
const { requireLogin, requireAdmin } = require('../middleware');

const upload = multer({ dest: os.tmpdir(), limits: { fileSize: 200 * 1024 * 1024 } });

router.get('/', requireLogin, async (req, res, next) => {
  try {
    const now = new Date();
    const assets = await Asset.find().select('-drm_key_id -__v').lean();
    res.json(assets.map((a) => ({
      ...a,
      status: now < a.licence_start ? 'Upcoming' : now > a.licence_end ? 'Expired' : 'Active License',
    })));
  } catch (err) { next(err); }
});

// Admin ingest: upload a video or audio file with its licence terms.
router.post('/', requireLogin, requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    const b = req.body;
    const territories = String(b.territories || '').split(',').map((t) => t.trim().toUpperCase()).filter(Boolean);
    const draft = new Asset({
      asset_id: b.asset_id, title: b.title, category: b.category, creator: b.creator,
      allowed_territories: territories.length ? territories : undefined,
      licence_start: b.licence_start, licence_end: b.licence_end,
      drm_key: Buffer.alloc(16), drm_key_id: 'pending',
    });
    if (!req.file) return res.status(400).json({ error: 'A media file is required' });
    // Validate before touching the disk: asset_id becomes a folder name.
    await draft.validate();
    if (await Asset.exists({ asset_id: draft.asset_id })) {
      return res.status(409).json({ error: 'Asset ID already exists' });
    }
    try {
      Object.assign(draft, await toEncryptedHls(req.file.path, draft.asset_id,
        { audioOnly: req.file.mimetype.startsWith('audio/') }));
    } catch {
      fs.rmSync(assetDir(draft.asset_id), { recursive: true, force: true });
      return res.status(400).json({ error: 'The file could not be transcoded' });
    }
    await draft.save();
    return res.status(201).json({ asset_id: draft.asset_id, title: draft.title });
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    return next(err);
  } finally {
    if (req.file) fs.rm(req.file.path, { force: true }, () => {});
  }
});

module.exports = router;
