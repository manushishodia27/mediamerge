const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set (copy .env.example to .env)');

module.exports = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mediamerge',
  jwtSecret: process.env.JWT_SECRET,
  mediaDir: process.env.MEDIA_DIR || path.join(__dirname, 'media'),
};
