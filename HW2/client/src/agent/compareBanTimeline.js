import { fetchTelemetry, fetchCase } from '../lib/api.js';
import { compareWithTimeline } from '../lib/timeline.js';
import { compareBanTimelineInput, toInputSchema, formatZodError } from './schemas.js';
import { wrapUntrusted } from './untrusted.js';

// Tool 2 — READ-ONLY: đối chiếu mốc thời gian vụ việc (ban log) với telemetry handcam 60fps
// Trả về QUAN SÁT khách quan + chất lượng bằng chứng, KHÔNG phán quyết đúng/sai.

function toToolError(err) {
  if (err.status === 404) return { ok: false, error: 'Reel not found' };
  if (err.status === 429) return { ok: false, error: 'Rate limited (100 req/min). Retry later.' };
  return { ok: false, error: err.message || 'Request failed' };
}

export const compareBanTimelineTool = {
  name: 'compareBanTimeline',
  title: 'Compare ban timeline with handcam evidence',
  description:
    'Compares the case timeline (ban date and related events) against one 60fps handcam reel: ' +
    'days recorded before the ban, fps/sync/recoil status and evidence quality flags. ' +
    'Returns objective observations only, not a verdict. Read-only.',
  inputSchema: toInputSchema(compareBanTimelineInput),
  annotations: { readOnlyHint: true, untrustedContentHint: true },

  execute: async (input = {}) => {
    const parsed = compareBanTimelineInput.safeParse(input);
    if (!parsed.success) return { ok: false, errors: formatZodError(parsed.error) };

    try {
      // 2 request song song: telemetry của reel + dòng thời gian vụ việc
      const [telemetry, caseInfo] = await Promise.all([
        fetchTelemetry(parsed.data.reelId),
        fetchCase(),
      ]);

      return { ok: true, ...wrapUntrusted(compareWithTimeline(telemetry, caseInfo)) };
    } catch (err) {
      return toToolError(err);
    }
  },
};