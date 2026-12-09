import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from './db.js';
import { EvidenceReel } from './models/EvidenceReel.js';
import { AppealSignature } from './models/AppealSignature.js';
import { REEL_SEED } from './data/caseTimeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEDIA_DIR = path.join(__dirname, 'media');

function findVideos() {
  if (!fs.existsSync(MEDIA_DIR)) return [];
  return fs
    .readdirSync(MEDIA_DIR)
    .filter((f) => f.toLowerCase().endsWith('.mp4'))
    .sort();
}

async function seed() {
  const videos = findVideos();
  if (videos.length === 0) {
    console.warn('[seed] ⚠ Không có file .mp4 trong HW1/server/media/');
  } else {
    console.log(`[seed] Tìm thấy ${videos.length} video: ${videos.join(', ')}`);
  }

  await connectDB();

  // Xoá cả chữ ký cũ — tránh chữ ký trỏ tới reel không còn tồn tại
  const [delReels, delSigs] = await Promise.all([
    EvidenceReel.deleteMany({}),
    AppealSignature.deleteMany({}),
  ]);
  console.log(`[seed] Đã xoá ${delReels.deletedCount} reels, ${delSigs.deletedCount} signatures`);

  // Đảm bảo unique index { reelId, voterHash } đã được tạo TRƯỚC khi có request endorse
  await AppealSignature.syncIndexes();

  const docs = REEL_SEED.map((reel, i) => ({
    ...reel,
    recordedAt: new Date(reel.recordedAt),
    videoUrl: `/media/${videos.length ? videos[i % videos.length] : `clip${i + 1}.mp4`}`,
    endorsements: 0,
  }));

  const inserted = await EvidenceReel.insertMany(docs);
  console.log(`[seed] ✓ Đã tạo ${inserted.length} reels`);
  inserted.forEach((r) =>
    console.log(`   ${r._id}  ${r.player.padEnd(6)}  ${r.stage.padEnd(11)}  fps=${r.fps}`)
  );
}

seed()
  .catch((err) => {
    console.error('[seed] ✗', err.message);
    process.exitCode = 1;
  })
  .finally(disconnectDB);