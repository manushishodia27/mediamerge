const mongoose = require('mongoose');

module.exports = mongoose.model('RoyaltyLedger', new mongoose.Schema({
  period: { type: String, required: true, unique: true },
  pool: Number,
  total_hours: Number,
  lines: [{ _id: false, asset_id: String, creator: String, hours: Number, share_pct: Number, royalty: Number }],
}, { timestamps: true }));
