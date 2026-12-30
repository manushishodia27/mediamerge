const mongoose = require('mongoose');

module.exports = mongoose.model('User', new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['subscriber', 'admin'], default: 'subscriber' },
  country: { type: String, required: true },
}));
