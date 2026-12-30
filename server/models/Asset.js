const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  asset_id: { type: String, required: true, unique: true, match: /^[A-Z]+-\d+$/ },
  title: { type: String, required: true },
  category: { type: String, required: true },
  creator: { type: String, required: true },
  allowed_territories: { type: [String], required: true }, // ISO country codes, or '*' for worldwide
  licence_start: { type: Date, required: true },
  licence_end: { type: Date, required: true },
  drm_key_id: { type: String, required: true },
  drm_key: { type: Buffer, required: true, select: false }, // 16-byte AES content key
});

module.exports = mongoose.model('Asset', assetSchema);
