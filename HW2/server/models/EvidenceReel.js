import mongoose from 'mongoose';

// HW1 — EvidenceReel (mở rộng từ EX1)
// Thêm: zone, recordedAt; endorsements chỉ tăng qua transaction cùng AppealSignature.
export const PLAYERS = ['Himass', 'TanVuu'];
export const STAGES = ['Group Stage', 'Semi Final', 'Grand Final', 'Scrim'];
export const ZONES = ['SEA', 'KR', 'EU', 'NA'];

const evidenceReelSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'title là bắt buộc'],
      trim: true,
      maxlength: 120,
    },
    player: {
      type: String,
      required: true,
      enum: { values: PLAYERS, message: 'player không hợp lệ: {VALUE}' },
    },
    stage: {
      type: String,
      required: true,
      enum: { values: STAGES, message: 'stage không hợp lệ: {VALUE}' },
    },
    zone: {
      type: String,
      enum: { values: ZONES, message: 'zone không hợp lệ: {VALUE}' },
      default: 'SEA',
    },
    videoUrl: {
      type: String,
      required: [true, 'videoUrl là bắt buộc'],
      trim: true,
    },
    posterUrl: {
      type: String,
      trim: true,
    },
    fps: {
      type: Number,
      required: true,
      default: 60,
      min: 0,
      max: 240,
    },
    verticalRecoilDeg: {
      type: Number,
      required: [true, 'verticalRecoilDeg là bắt buộc'],
      min: 0,
    },
    syncOffsetMs: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    recordedAt: {
      type: Date,
      required: true,
    },
    endorsements: {
      type: Number,
      default: 0,
      min: [0, 'endorsements không được âm'],
    },
  },
  { timestamps: true }
);

// Feed: mới nhất trước, nhiều endorse trước (slide 25)
evidenceReelSchema.index({ createdAt: -1, endorsements: -1 });
// Lọc theo player + stage
evidenceReelSchema.index({ player: 1, stage: 1 });

export const EvidenceReel = mongoose.model('EvidenceReel', evidenceReelSchema);