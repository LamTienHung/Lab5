import { fetchReels, fetchTelemetry } from '../lib/api.js';
import { getFpsBadge, getSyncStatus } from '../lib/telemetry.js';
import { queryEvidenceTelemetryInput, toInputSchema, formatZodError } from './schemas.js';
import { wrapUntrusted, cleanText } from './untrusted.js';

// Tool 1 — READ-ONLY: fps stability, vertical recoil & desync telemetry
// Chạy tự động (không cần consent), trong giới hạn 100 req/min của server.

function toTelemetry(reel) {
  return {
    reelId: reel._id ?? reel.reelId,
    player: reel.player,
    stage: reel.stage,
    zone: reel.zone,
    recordedAt: reel.recordedAt,
    fps: reel.fps,
    fpsStatus: getFpsBadge(reel.fps).label,
    frameDeltaMs: reel.frameDeltaMs ?? (reel.fps > 0 ? Number((1000 / reel.fps).toFixed(2)) : null),
    verticalRecoilDeg: reel.verticalRecoilDeg,
    syncOffsetMs: reel.syncOffsetMs,
    syncStatus: getSyncStatus(reel.syncOffsetMs).label,
    // Tiêu đề do người dùng đặt → untrusted, đã làm sạch & cắt ngắn
    ...(reel.title ? { title: cleanText(reel.title, 120) } : {}),
  };
}

function toToolError(err) {
  if (err.status === 404) return { ok: false, error: 'Reel not found' };
  if (err.status === 429) return { ok: false, error: 'Rate limited (100 req/min). Retry later.' };
  return { ok: false, error: err.message || 'Request failed' };
}

export const queryEvidenceTelemetryTool = {
  name: 'queryEvidenceTelemetry',
  title: 'Query evidence telemetry',
  description:
    'Returns fps stability, vertical weapon recoil and handcam/game desync telemetry for evidence reels. ' +
    'Provide reelId for one reel, or filter by player/stage. Read-only.',
  inputSchema: toInputSchema(queryEvidenceTelemetryInput),
  annotations: { readOnlyHint: true, untrustedContentHint: true },

  execute: async (input = {}) => {
    const parsed = queryEvidenceTelemetryInput.safeParse(input);
    if (!parsed.success) return { ok: false, errors: formatZodError(parsed.error) };
    const { reelId, player, stage, limit } = parsed.data;

    try {
      if (reelId) {
        const telemetry = await fetchTelemetry(reelId);
        return { ok: true, ...wrapUntrusted({ count: 1, reels: [toTelemetry(telemetry)] }) };
      }

      const reels = await fetchReels({ player, stage });
      const items = reels.slice(0, limit).map(toTelemetry);
      return { ok: true, ...wrapUntrusted({ count: items.length, reels: items }) };
    } catch (err) {
      return toToolError(err);
    }
  },
};