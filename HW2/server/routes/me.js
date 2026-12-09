import { Router } from 'express';
import { AppealSignature } from '../models/AppealSignature.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { computeVoterHash } from '../lib/voterHash.js';

// Mount trong server.js: app.use('/api/v2/me', meRouter)
// Mọi route trong file này yêu cầu đăng nhập.
const router = Router();
router.use(verifyFirebaseToken);

// GET /api/v2/me/endorsements → { reelIds: [...] }
// Dùng để client hiển thị nút endorse ở trạng thái "đã ủng hộ" (aria-pressed=true)
router.get('/endorsements', async (req, res) => {
  const voterHash = computeVoterHash(req.user.uid);

  const signatures = await AppealSignature.find({ voterHash }, { reelId: 1, _id: 0 })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ reelIds: signatures.map((s) => s.reelId.toString()) });
});

export default router;