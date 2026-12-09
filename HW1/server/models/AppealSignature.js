import mongoose from 'mongoose';

// HW1 — AppealSignature: mỗi (reel, người ủng hộ) chỉ tồn tại ĐÚNG 1 bản ghi.
// Compound unique index { reelId, voterHash } → insert lần 2 bị MongoDB từ chối (E11000)
// → route trả 409, KHÔNG $inc thêm. Đây là nền tảng của tính idempotent.
const HASH_PATTERN = /^[a-f0-9]{64}$/; // SHA-256 dạng hex

const appealSignatureSchema = new mongoose.Schema(
  {
    reelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EvidenceReel',
      required: true,
    },
    voterHash: {
      type: String,
      required: true,
      match: [HASH_PATTERN, 'voterHash phải là SHA-256 hex'],
    },
    // Hash IP riêng — chỉ phục vụ kiểm tra lạm dụng, KHÔNG tham gia khoá idempotent
    ipHash: {
      type: String,
      match: [HASH_PATTERN, 'ipHash phải là SHA-256 hex'],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Khoá idempotent (slide 30)
appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });
// Tra cứu "tôi đã ủng hộ những reel nào"
appealSignatureSchema.index({ voterHash: 1, createdAt: -1 });

export const AppealSignature = mongoose.model('AppealSignature', appealSignatureSchema);