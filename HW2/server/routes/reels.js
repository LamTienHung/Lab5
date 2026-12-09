import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel, PLAYERS, STAGES } from '../models/EvidenceReel.js';
import { AppealSignature } from '../models/AppealSignature.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { computeVoterHash, computeIpHash, getClientIp } from '../lib/voterHash.js';

// Mount trong server.js: app.use('/api/v2/reels', reelsRouter)
// Express 5: async handler reject → tự chuyển tới errorHandler.
const router = Router();

function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }
  next();
}

// GET /api/v2/reels?player=Himass&stage=Grand%20Final
router.get('/', async (req, res) => {
  const { player, stage } = req.query;

  if (player && !PLAYERS.includes(player)) {
    return res.status(400).json({ error: `Invalid player. Allowed: ${PLAYERS.join(', ')}` });
  }
  if (stage && !STAGES.includes(stage)) {
    return res.status(400).json({ error: `Invalid stage. Allowed: ${STAGES.join(', ')}` });
  }

  const filter = {};
  if (player) filter.player = player;
  if (stage) filter.stage = stage;

  const reels = await EvidenceReel.find(filter)
    .sort({ recordedAt: -1, endorsements: -1 })
    .lean();

  res.json(reels);
});

// GET /api/v2/reels/:id/telemetry — dữ liệu telemetry gọn cho agent (llms.txt)
router.get('/:id/telemetry', validateId, async (req, res) => {
  const reel = await EvidenceReel.findById(req.params.id, {
    player: 1,
    stage: 1,
    zone: 1,
    recordedAt: 1,
    fps: 1,
    verticalRecoilDeg: 1,
    syncOffsetMs: 1,
  }).lean();

  if (!reel) return res.status(404).json({ error: 'Reel not found' });

  res.json({
    reelId: reel._id,
    player: reel.player,
    stage: reel.stage,
    zone: reel.zone,
    recordedAt: reel.recordedAt,
    fps: reel.fps,
    // Thời gian giữa 2 khung hình (ms) — 60fps ≈ 16.7ms
    frameDeltaMs: reel.fps > 0 ? Number((1000 / reel.fps).toFixed(2)) : null,
    verticalRecoilDeg: reel.verticalRecoilDeg,
    syncOffsetMs: reel.syncOffsetMs,
  });
});

// GET /api/v2/reels/:id
router.get('/:id', validateId, async (req, res) => {
  const reel = await EvidenceReel.findById(req.params.id).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  res.json(reel);
});

// PATCH /api/v2/reels/:id/endorse — IDEMPOTENT ATOMIC ENDORSE (giữ nguyên HW1)
router.patch('/:id/endorse', validateId, verifyFirebaseToken, async (req, res) => {
  const reelId = req.params.id;
  const voterHash = computeVoterHash(req.user.uid);
  const ipHash = computeIpHash(getClientIp(req));

  const session = await mongoose.startSession();
  try {
    let updated = null;

    await session.withTransaction(async () => {
      await AppealSignature.create([{ reelId, voterHash, ipHash }], { session });

      updated = await EvidenceReel.findByIdAndUpdate(
        reelId,
        { $inc: { endorsements: 1 } },
        { new: true, runValidators: true, session }
      ).lean();

      if (!updated) {
        const notFound = new Error('Reel not found');
        notFound.status = 404;
        throw notFound;
      }
    });

    return res.status(200).json({ reel: updated, endorsed: true });
  } catch (err) {
    if (err?.code === 11000) {
      const current = await EvidenceReel.findById(reelId, { endorsements: 1 }).lean();
      return res.status(409).json({
        error: 'Already endorsed',
        endorsed: true,
        reelId,
        endorsements: current?.endorsements ?? null,
      });
    }
    throw err;
  } finally {
    await session.endSession();
  }
});

export default router;