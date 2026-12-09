import { memo } from 'react';
import { Bot, User, FileText } from 'lucide-react';
import { useAppState } from '../context/hooks.js';

const timeFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const TONE_LABEL = { formal: 'Trang trọng', neutral: 'Trung lập', urgent: 'Khẩn thiết' };

function DraftItem({ draft }) {
  const fromAgent = draft.origin === 'agent';
  const OriginIcon = fromAgent ? Bot : User;

  return (
    <li className={fromAgent ? 'draft draft--agent' : 'draft'}>
      <div className="draft__meta">
        <span className="origin-tag">
          <OriginIcon size={14} aria-hidden="true" />
          {fromAgent ? 'Agent soạn (đã xác nhận)' : 'Bạn soạn'}
        </span>
        <span>{TONE_LABEL[draft.tone] ?? draft.tone}</span>
        <span>{draft.reelIds.length} clip</span>
        <time dateTime={draft.createdAt}>{timeFormat.format(new Date(draft.createdAt))}</time>
      </div>

      {/* Text thuần — React tự escape */}
      <p className="draft__summary">{draft.summary}</p>

      {draft.evidencePoints.length > 0 && (
        <ul className="draft__points">
          {draft.evidencePoints.map((point, i) => (
            // Luận điểm không có id riêng và không đổi thứ tự → index + nội dung làm key ổn định
            <li key={`${i}-${point}`}>{point}</li>
          ))}
        </ul>
      )}

      <p className="draft__status">Trạng thái: bản nháp (chưa đăng)</p>
    </li>
  );
}

const MemoDraftItem = memo(DraftItem);

export default function AppealDrafts() {
  const { drafts, user } = useAppState();

  return (
    <section className="panel" aria-labelledby="drafts-heading">
      <h2 id="drafts-heading" className="panel__title">
        <FileText size={18} aria-hidden="true" /> Bản nháp của tôi
      </h2>

      {!user ? (
        <p className="panel-message">Đăng nhập để xem bản nháp.</p>
      ) : drafts.length === 0 ? (
        <p className="panel-message">Chưa có bản nháp nào.</p>
      ) : (
        <ol className="draft-list" aria-live="polite" aria-relevant="additions">
          {drafts.map((d) => (
            <MemoDraftItem key={d._id} draft={d} />
          ))}
        </ol>
      )}
    </section>
  );
}