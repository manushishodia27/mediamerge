const mongoose = require('mongoose');

// Verified viewing time per asset per month
const usageSchema = new mongoose.Schema({
  asset_id: { type: String, required: true },
  creator: { type: String, required: true },
  period: { type: String, required: true }, // YYYY-MM
  seconds: { type: Number, default: 0 },
});
usageSchema.index({ asset_id: 1, period: 1 }, { unique: true });

module.exports = mongoose.model('Usage', usageSchema);
