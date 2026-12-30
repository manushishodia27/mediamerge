// Creates demo users, three encrypted sample assets and one month of usage. ERASES existing data.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('../config');
const Asset = require('../models/Asset');
const User = require('../models/User');
const Usage = require('../models/Usage');
const RoyaltyLedger = require('../models/RoyaltyLedger');
const { toEncryptedHls } = require('../services/TranscoderService');

const ASSETS = [
  ['FILM-402', 'Cyber Odyssey 2026', 'Sci-Fi Feature', 'Aura Studios', ['IN', 'US', 'GB', 'DE'], '2026-01-01', '2027-12-31'],
  ['AUDIO-88', 'Indie Music Sessions', 'Audio Special', 'SoundWave Collective', ['IN', 'AP', 'SG'], '2026-03-01', '2026-11-30'],
  ['DOC-109', 'Global Tech Summit Doc', 'Documentary', 'Visionary Media', ['*'], '2026-01-01', '2027-12-31'],
];
const USAGE = [ // hours streamed in November 2026
  ['FILM-402', 'Aura Studios', 35000], ['DOC-109', 'Visionary Media', 25000],
  ['AUDIO-88', 'SoundWave Collective', 15000], ['SER-210', 'Northlight Pictures', 30000],
  ['SER-311', 'Pixel Forge', 20000],
];

// Generates a 20-second test clip, so no copyrighted media is shipped.
function sample(file, audioOnly, tone) {
  const video = audioOnly ? [] : ['-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=24'];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...video,
    '-f', 'lavfi', '-i', `sine=frequency=${tone}`, '-t', '20', file]);
}

async function seed() {
  await mongoose.connect(config.mongoUri);
  await Promise.all([Asset, User, Usage, RoyaltyLedger].map((m) => m.deleteMany({})));
  await Promise.all([Asset, User, Usage, RoyaltyLedger].map((m) => m.init()));
  fs.rmSync(config.mediaDir, { recursive: true, force: true });

  const password_hash = await bcrypt.hash(process.env.DEMO_PASSWORD || 'Demo@1234', 10);
  await User.insertMany([
    { email: 'subscriber@mediamerge.io', country: 'IN' },
    { email: 'viewer.fr@mediamerge.io', country: 'FR' },
    { email: 'admin@mediamerge.io', country: 'IN', role: 'admin' },
  ].map((u) => ({ ...u, password_hash })));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-seed-'));
  for (const [index, row] of ASSETS.entries()) {
    const [asset_id, title, category, creator, allowed_territories, licence_start, licence_end] = row;
    const audioOnly = asset_id.startsWith('AUDIO');
    const source = path.join(tmp, `${asset_id}.${audioOnly ? 'wav' : 'mp4'}`);
    sample(source, audioOnly, 330 + index * 110);
    const keys = await toEncryptedHls(source, asset_id, { audioOnly });
    await Asset.create({
      asset_id, title, category, creator, allowed_territories, licence_start,
      licence_end: `${licence_end}T23:59:59Z`, ...keys,
    });
    console.log(`[info] ${asset_id} transcoded to encrypted HLS`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });

  await Usage.insertMany(USAGE.map(([asset_id, creator, hours]) => (
    { asset_id, creator, period: '2026-11', seconds: hours * 3600 })));
  console.log('[success] Demo data ready');
}

seed().catch((err) => { console.error(err); process.exitCode = 1; }).finally(() => mongoose.disconnect());
