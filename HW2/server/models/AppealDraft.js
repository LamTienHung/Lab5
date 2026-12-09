import mongoose from 'mongoose';

// HW2 — Đơn kháng nghị cộng đồng ở trạng thái BẢN NHÁP (staged).
// Tool `draftCommunityAppeal` chỉ tạo bản nháp, KHÔNG đăng công khai.
export const APPEAL_TONES = ['formal', 'neutral', 'urgent'];
export const APPEAL_ORIGINS = ['human', 'agent'];
const HASH_PATTERN = /^[a-f0-9]{64}$/;

const appealDraftSchema = new mongoose.Schema(
  {
    // Danh tính tác giả: HMAC(uid) — không lưu uid gốc
    authorHash: {
      type: String,
      required: true,
      match: [HASH_PATTERN, 'authorHash phải là SHA-256 hex'],
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    reelIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'EvidenceReel' }],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 5,
        message: 'Cần từ 1 đến 5 reel làm bằng chứng',
      },
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      minlength: [20, 'Tóm tắt tối thiểu 20 ký tự'],
      maxlength: [1000, 'Tóm tắt tối đa 1000 ký tự'],
    },
    evidencePoints: {
      type: [{ type: String, trim: true, maxlength: 200 }],
      validate: {
        validator: (arr) => arr.length <= 5,
        message: 'Tối đa 5 luận điểm',
      },
      default: [],
    },
    tone: {
      type: String,
      enum: { values: APPEAL_TONES, message: 'tone không hợp lệ: {VALUE}' },
      default: 'neutral',
    },
    // Ai soạn: người dùng tự điền form, hay AI agent qua WebMCP (đã được người dùng xác nhận)
    origin: {
      type: String,
      enum: { values: APPEAL_ORIGINS, message: 'origin không hợp lệ: {VALUE}' },
      required: true,
    },
    status: {
      type: String,
      enum: ['draft'],
      default: 'draft',
    },
  },
  { timestamps: true }
);

// "Bản nháp của tôi", mới nhất trước
appealDraftSchema.index({ authorHash: 1, createdAt: -1 });

export const AppealDraft = mongoose.model('AppealDraft', appealDraftSchema);