import { Router } from 'express';
import { Message } from '../models/Message.js';
import { ROOMS, isValidRoom } from '../data/rooms.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';

// Mount trong server.js: app.use('/api/v2/rooms', roomsRouter)
const router = Router();

// Chỉ chấp nhận phòng có trong danh sách (không còn chấp nhận mọi chuỗi khớp regex như EX2)
function validateRoom(req, res, next) {
  const roomId = String(req.params.roomId || '').toLowerCase();
  if (!isValidRoom(roomId)) {
    return res.status(404).json({ error: 'Room not found' });
  }
  req.roomId = roomId;
  next();
}

// GET /api/v2/rooms — danh sách phòng (public)
router.get('/', (req, res) => {
  res.json(ROOMS);
});

// GET /api/v2/rooms/:roomId/messages?limit=50 — lịch sử (cũ → mới), public read
router.get('/:roomId/messages', validateRoom, async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

  const latest = await Message.find({ roomId: req.roomId }, { senderUid: 1, senderName: 1, senderPhoto: 1, role: 1, text: 1, roomId: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.json(latest.reverse());
});

// POST /api/v2/rooms/:roomId/messages — BẮT BUỘC token (401 trước khi chạm MongoDB)
// Route CHỈ lưu DB. Broadcast do Change Stream đảm nhận.
router.post('/:roomId/messages', validateRoom, verifyFirebaseToken, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';

  const message = await Message.create({
    roomId: req.roomId,
    senderUid: req.user.uid,     // danh tính từ token đã xác thực
    senderName: req.user.name,
    senderPhoto: req.user.picture,
    role: 'user',                // HW3 không có agent → luôn 'user'
    text,
  });

  res.status(201).json({ _id: message._id, roomId: message.roomId, createdAt: message.createdAt });
});

export default router;