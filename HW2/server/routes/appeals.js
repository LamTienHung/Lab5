import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppealDraft, APPEAL_TONES, APPEAL_ORIGINS } from '../models/AppealDraft.js';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { computeVoterHash } from '../lib/voterHash.js';

// Mount trong server.js: app.use('/api/v2/appeals', appealsRouter)
// Mọi route yêu cầu đăng nhập. Server VALIDATE LẠI bằng Zod — không tin client/agent.
const router = Router();
router.use(verifyFirebaseToken);

const MAX_DRAFTS_PER_HOUR = 10;

// Làm sạch văn bản: bỏ thẻ HTML, ký tự điều khiển, gộp khoảng trắng
function cleanText(value) {
  return String(value)
    .replace(/<[^>]*>/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const noLinks = (s) => !/(https?:\/\/|www\.)/i.test(s);

const appealInput = z.object({
  reelIds: z
    .array(z.string().refine((id) => mongoose.isValidObjectId(id), 'reelId không hợp lệ'))
    .min(1, 'Cần ít nhất 1 reel')
    .max(5, 'Tối đa 5 reel')
    .refine((ids) => new Set(ids).size === ids.length, 'reelIds bị trùng'),
  summary: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(20, 'Tóm tắt tối thiểu 20 ký tự').max(1000, 'Tóm tắt tối đa 1000 ký tự'))
    .refine(noLinks, 'Không được chèn đường link'),
  evidencePoints: z
    .array(
      z
        .string()
        .transform(cleanText)
        .pipe(z.string().min(1).max(200, 'Mỗi luận điểm tối đa 200 ký tự'))
        .refine(noLinks, 'Không được chèn đường link')
    )
    .max(5, 'Tối đa 5 luận điểm')
    .default([]),
  tone: z.enum(APPEAL_TONES).default('neutral'),
  origin: z.enum(APPEAL_ORIGINS),
});

// POST /api/v2/appeals — lưu BẢN NHÁP (staged), không đăng công khai
router.post('/', async (req, res) => {
  const parsed = appealInput.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  const input = parsed.data;
  const authorHash = computeVoterHash(req.user.uid);

  // Giới hạn tạo bản nháp: chống agent spam
  const recent = await AppealDraft.countDocuments({
    authorHash,
    createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
  });
  if (recent >= MAX_DRAFTS_PER_HOUR) {
    return res.status(429).json({ error: `Tối đa ${MAX_DRAFTS_PER_HOUR} bản nháp mỗi giờ` });
  }

  // Mọi reel được trích dẫn phải tồn tại thật
  const found = await EvidenceReel.countDocuments({ _id: { $in: input.reelIds } });
  if (found !== input.reelIds.length) {
    return res.status(400).json({ error: 'Có reelId không tồn tại' });
  }

  const draft = await AppealDraft.create({
    ...input,
    authorHash,
    authorName: req.user.name,
    status: 'draft',
  });

  res.status(201).json({
    _id: draft._id,
    status: draft.status,
    origin: draft.origin,
    reelIds: draft.reelIds,
    summary: draft.summary,
    evidencePoints: draft.evidencePoints,
    tone: draft.tone,
    createdAt: draft.createdAt,
  });
});

// GET /api/v2/appeals/mine — 20 bản nháp gần nhất của người dùng
router.get('/mine', async (req, res) => {
  const authorHash = computeVoterHash(req.user.uid);
  const drafts = await AppealDraft.find(
    { authorHash },
    { authorHash: 0, __v: 0 }
  )
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.json(drafts);
});

export default router;