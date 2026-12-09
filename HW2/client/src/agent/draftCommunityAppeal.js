import { auth } from '../lib/firebase.js';
import { createAppealDraft } from '../lib/api.js';
import { draftCommunityAppealInput, toInputSchema, formatZodError } from './schemas.js';
import { cleanText, checkAgentText } from './untrusted.js';
import { requestConsent } from './modelContext.js';

// Tool 3 — MUTATION: soạn & STAGE (lưu bản nháp) đơn kháng nghị cộng đồng.
// Thứ tự bắt buộc: Zod validate → làm sạch + chặn injection → CONSENT → network.
// Người dùng từ chối → throw, KHÔNG gửi request (sửa lỗi contract slide 31: không kiểm tra kết quả consent).

const MIN_INTERVAL_MS = 10_000; // chống agent spam: 1 bản nháp / 10 giây
let lastStagedAt = 0;

const TONE_LABEL = { formal: 'Trang trọng', neutral: 'Trung lập', urgent: 'Khẩn thiết' };

function buildConsentMessage(draft, user) {
  const points = draft.evidencePoints.length
    ? draft.evidencePoints.map((p, i) => `  ${i + 1}. ${p}`).join('\n')
    : '  (không có)';
  return [
    `Lưu BẢN NHÁP đơn kháng nghị dưới tên ${user.displayName || user.email}:`,
    '',
    `• Giọng văn: ${TONE_LABEL[draft.tone]}`,
    `• Bằng chứng: ${draft.reelIds.length} reel`,
    `• Tóm tắt: "${draft.summary}"`,
    '• Luận điểm:',
    points,
    '',
    '(Chỉ lưu bản nháp — chưa đăng công khai.)',
  ].join('\n');
}

// Factory: nhận callback để UI cập nhật danh sách bản nháp sau khi lưu thành công
export function createDraftCommunityAppealTool({ onDrafted } = {}) {
  return {
    name: 'draftCommunityAppeal',
    title: 'Draft community appeal',
    description:
      'Drafts a community appeal citing 1-5 evidence reels and stages it as a PRIVATE DRAFT for the signed-in user. ' +
      'Plain text only, no links. Requires explicit user confirmation before anything is saved.',
    inputSchema: toInputSchema(draftCommunityAppealInput),
    annotations: { readOnlyHint: false, consequentialHint: true },

    execute: async (input = {}, client) => {
      // 1) Validate cấu trúc bằng Zod (strict: từ chối field lạ)
      const parsed = draftCommunityAppealInput.safeParse(input);
      if (!parsed.success) return { ok: false, errors: formatZodError(parsed.error) };

      // 2) Làm sạch + chặn link / mẫu prompt injection
      const draft = {
        ...parsed.data,
        summary: cleanText(parsed.data.summary, 1000),
        evidencePoints: parsed.data.evidencePoints.map((p) => cleanText(p, 200)).filter(Boolean),
      };
      const textErrors = [
        checkAgentText(draft.summary, 'summary'),
        ...draft.evidencePoints.map((p, i) => checkAgentText(p, `evidencePoints.${i}`)),
      ].filter(Boolean);
      if (textErrors.length) return { ok: false, errors: textErrors };
      if (draft.summary.length < 20) return { ok: false, error: 'summary quá ngắn sau khi làm sạch (< 20 ký tự)' };

      // 3) Điều kiện ngữ cảnh
      const user = auth.currentUser;
      if (!user) return { ok: false, error: 'User is not signed in.' };

      const wait = lastStagedAt + MIN_INTERVAL_MS - Date.now();
      if (wait > 0) return { ok: false, error: `Rate limited. Retry in ${Math.ceil(wait / 1000)}s.` };

      // 4) CONSENT GATE — hiển thị NGUYÊN VĂN nội dung sẽ lưu, kiểm tra KẾT QUẢ
      const confirmed = await requestConsent(client, buildConsentMessage(draft, user));
      if (!confirmed) {
        throw new Error('Action canceled by user');
      }

      // 5) Chỉ sau khi đồng ý mới gọi API — origin do code quyết định, không do agent khai
      lastStagedAt = Date.now();
      try {
        const saved = await createAppealDraft(draft, 'agent');
        onDrafted?.(saved);
        return { ok: true, draftId: saved._id, status: saved.status, reelIds: saved.reelIds };
      } catch (err) {
        if (err.status === 400) return { ok: false, error: err.data?.error, errors: err.data?.details };
        if (err.status === 429) return { ok: false, error: err.data?.error || 'Rate limited by server.' };
        if (err.status === 401) return { ok: false, error: 'Session expired. Ask the user to sign in again.' };
        throw err;
      }
    },
  };
}