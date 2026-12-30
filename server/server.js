const { execFile } = require('child_process');
const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');

async function start() {
  const began = Date.now();
  console.log(`[info] Starting MediaMerge Express Server on Node.js ${process.version}...`);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log(`[info] Connected to MongoDB: ${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name}`);
  execFile('ffmpeg', ['-version'], (err) => console.log(err
    ? '[warn] FFmpeg not found: uploads and seeding will not work'
    : '[info] Video Transcoder Service: FFmpeg / HLS Segmenter Ready'));
  app.listen(config.port, () => {
    console.log(`[info] Express API Gateway initialized on port ${config.port} (http://localhost:${config.port})`);
    console.log(`[success] MediaMerge Server started in ${((Date.now() - began) / 1000).toFixed(3)} seconds`);
  });
}

start().catch((err) => { console.error('[error]', err.message); process.exit(1); });
