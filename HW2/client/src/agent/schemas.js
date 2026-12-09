import { z } from 'zod';

// Zod = NGUỒN DUY NHẤT cho schema của 3 tool:
// 1. Validate input agent gửi vào (safeParse)
// 2. Sinh inputSchema (JSON Schema) khai báo cho WebMCP (z.toJSONSchema)
// 3. Validate form của người dùng (AppealComposer)
// Không dùng .transform() trong schema input — JSON Schema không biểu diễn được transform;
// việc làm sạch text thực hiện SAU khi parse (xem untrusted.js).

export const PLAYERS = ['Himass', 'TanVuu'];
export const STAGES = ['Group Stage', 'Semi Final', 'Grand Final', 'Scrim'];
export const TONES = ['formal', 'neutral', 'urgent'];

const objectId = z
  .string()
  .regex(/^[a-f0-9]{24}$/i, 'reelId phải là ObjectId (24 ký tự hex)')
  .describe('Evidence reel id (24-char hex ObjectId)');

// ---------- Tool 1: queryEvidenceTelemetry (read-only) ----------
export const queryEvidenceTelemetryInput = z
  .object({
    reelId: objectId.optional(),
    player: z.enum(PLAYERS).optional().describe('Filter by player tag'),
    stage: z.enum(STAGES).optional().describe('Filter by tournament stage'),
    limit: z.number().int().min(1).max(20).default(10).describe('Max reels returned (1-20)'),
  })
  .strict();

// ---------- Tool 2: compareBanTimeline (read-only) ----------
export const compareBanTimelineInput = z
  .object({
    reelId: objectId,
  })
  .strict();

// ---------- Tool 3: draftCommunityAppeal (mutation) ----------
export const draftCommunityAppealInput = z
  .object({
    reelIds: z.array(objectId).min(1, 'Cần ít nhất 1 reel').max(5, 'Tối đa 5 reel').describe('Evidence reels cited (1-5)'),
    summary: z
      .string()
      .min(20, 'Tóm tắt tối thiểu 20 ký tự')
      .max(1000, 'Tóm tắt tối đa 1000 ký tự')
      .describe('Plain-text appeal summary, no links/HTML'),
    evidencePoints: z
      .array(z.string().min(1).max(200, 'Mỗi luận điểm tối đa 200 ký tự'))
      .max(5, 'Tối đa 5 luận điểm')
      .default([])
      .describe('Up to 5 short plain-text evidence points'),
    tone: z.enum(TONES).default('neutral').describe('Writing tone of the draft'),
  })
  .strict();

// Zod → JSON Schema cho WebMCP (io: 'input' → field có default được coi là optional)
export function toInputSchema(schema) {
  return z.toJSONSchema(schema, { io: 'input' });
}

// Lỗi Zod → mảng gọn, dễ đọc cho agent & UI
export function formatZodError(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(root)',
    message: issue.message,
  }));
}