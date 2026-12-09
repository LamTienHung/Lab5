import { useState } from 'react';
import { FilePenLine, Loader2 } from 'lucide-react';
import { useAppState, useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { createAppealDraft } from '../lib/api.js';
import { draftCommunityAppealInput, formatZodError, TONES } from '../agent/schemas.js';
import { cleanText, hasLink } from '../agent/untrusted.js';

const TONE_LABEL = { formal: 'Trang trọng', neutral: 'Trung lập', urgent: 'Khẩn thiết' };

// Giao diện NGƯỜI tương ứng tool draftCommunityAppeal — dùng CÙNG schema Zod
export default function AppealComposer() {
  const { reels, user } = useAppState();
  const dispatch = useAppDispatch();

  const [reelIds, setReelIds] = useState([]);
  const [summary, setSummary] = useState('');
  const [pointsText, setPointsText] = useState('');
  const [tone, setTone] = useState('neutral');
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);

  const disabled = !user;

  const toggleReel = (id) => {
    setReelIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus('');

    const payload = {
      reelIds,
      summary: cleanText(summary, 1000),
      evidencePoints: pointsText
        .split('\n')
        .map((line) => cleanText(line, 200))
        .filter(Boolean),
      tone,
    };

    // Validate bằng đúng schema của tool agent
    const parsed = draftCommunityAppealInput.safeParse(payload);
    const fieldErrors = {};
    if (!parsed.success) {
      for (const { field, message } of formatZodError(parsed.error)) {
        const key = field.split('.')[0];
        fieldErrors[key] ??= message;
      }
    }
    if (hasLink(payload.summary)) fieldErrors.summary ??= 'Không được chèn đường link';
    if (payload.evidencePoints.some(hasLink)) fieldErrors.evidencePoints ??= 'Không được chèn đường link';

    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setSending(true);
    try {
      const saved = await createAppealDraft(parsed.data, 'human');
      dispatch({ type: ActionTypes.ADD_DRAFT, payload: saved });
      setStatus('Đã lưu bản nháp.');
      setReelIds([]);
      setSummary('');
      setPointsText('');
    } catch (err) {
      setStatus(err.data?.details?.[0]?.message || err.data?.error || 'Lưu thất bại, thử lại.');
    } finally {
      setSending(false);
    }
  };

  const errId = (name) => (errors[name] ? `appeal-${name}-error` : undefined);

  return (
    <section className="panel" aria-labelledby="composer-heading">
      <h2 id="composer-heading" className="panel__title">
        <FilePenLine size={18} aria-hidden="true" /> Soạn đơn kháng nghị
      </h2>

      {disabled && <p className="panel-message">Đăng nhập Google để soạn và lưu bản nháp.</p>}

      <form className="composer-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={disabled} aria-describedby={errId('reelIds')}>
          <legend>Bằng chứng trích dẫn (1–5 clip)</legend>
          <div className="check-grid">
            {reels.map((r) => (
              <label key={r._id} className="check">
                <input type="checkbox" checked={reelIds.includes(r._id)} onChange={() => toggleReel(r._id)} />
                <span>{r.player} · {r.stage}</span>
              </label>
            ))}
          </div>
          {errors.reelIds && <p id="appeal-reelIds-error" className="field-error">{errors.reelIds}</p>}
        </fieldset>

        <label className="field">
          <span>Tóm tắt <small>({summary.length}/1000)</small></span>
          <textarea
            rows={4}
            maxLength={1000}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(errors.summary)}
            aria-describedby={errId('summary')}
          />
          {errors.summary && <p id="appeal-summary-error" className="field-error">{errors.summary}</p>}
        </label>

        <label className="field">
          <span>Luận điểm <small>(mỗi dòng 1 ý, tối đa 5)</small></span>
          <textarea
            rows={3}
            value={pointsText}
            onChange={(e) => setPointsText(e.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(errors.evidencePoints)}
            aria-describedby={errId('evidencePoints')}
          />
          {errors.evidencePoints && (
            <p id="appeal-evidencePoints-error" className="field-error">{errors.evidencePoints}</p>
          )}
        </label>

        <label className="field">
          <span>Giọng văn</span>
          <select value={tone} onChange={(e) => setTone(e.target.value)} disabled={disabled}>
            {TONES.map((t) => (
              <option key={t} value={t}>{TONE_LABEL[t]}</option>
            ))}
          </select>
        </label>

        <button type="submit" className="btn btn--primary" disabled={disabled || sending}>
          {sending ? <Loader2 size={18} aria-hidden="true" className="spin" /> : <FilePenLine size={18} aria-hidden="true" />}
          {sending ? 'Đang lưu…' : 'Lưu bản nháp'}
        </button>

        <p className="form-status" role="status" aria-live="polite">{status}</p>
      </form>
    </section>
  );
}