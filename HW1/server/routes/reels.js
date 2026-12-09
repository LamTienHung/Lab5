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

// GET /api/v2/reels/:id
router.get('/:id', validateId, async (req, res) => {
  const reel = await EvidenceReel.findById(req.params.id).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  res.json(reel);
});

// PATCH /api/v2/reels/:id/endorse — IDEMPOTENT ATOMIC ENDORSE
// 1. Insert AppealSignature { reelId, voterHash }  (unique index)
// 2. $inc endorsements
// Cả 2 bước trong 1 TRANSACTION → hoặc cùng thành công, hoặc cùng huỷ.
// Trùng chữ ký (E11000) → 409 Conflict, KHÔNG tăng counter.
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
        // Reel không tồn tại → ném lỗi để transaction huỷ luôn chữ ký vừa tạo
        const notFound = new Error('Reel not found');
        notFound.status = 404;
        throw notFound;
      }
    });

    return res.status(200).json({ reel: updated, endorsed: true });
  } catch (err) {
    if (err?.code === 11000) {
      // Đã ký trước đó → trả số hiện tại để client đồng bộ, không tăng thêm
      const current = await EvidenceReel.findById(reelId, { endorsements: 1 }).lean();
      return res.status(409).json({
        error: 'Already endorsed',
        endorsed: true,
        reelId,
        endorsements: current?.endorsements ?? null,
      });
    }
    throw err; // 404 hoặc lỗi khác → errorHandler
  } finally {
    await session.endSession();
  }
});

export default router;