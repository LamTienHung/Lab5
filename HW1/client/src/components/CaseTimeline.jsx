import { memo } from 'react';
import { CalendarClock } from 'lucide-react';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

// Mốc thời gian vụ việc — dùng <details> gốc của HTML để thu/mở (không cần useState)
function CaseTimeline({ caseInfo }) {
  if (!caseInfo) return null;

  return (
    <details className="case-timeline">
      <summary className="case-timeline__summary">
        <CalendarClock size={16} aria-hidden="true" />
        <span>Dòng thời gian vụ việc</span>
      </summary>

      <div className="case-timeline__body">
        <ol className="case-timeline__list">
          {caseInfo.timeline.map((item) => (
            <li key={item.id} className="case-timeline__item">
              <time dateTime={item.date}>{dateFormat.format(new Date(item.date))}</time>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
              <small>Nguồn: {item.source}</small>
            </li>
          ))}
        </ol>

        <p className="case-timeline__disclaimer">{caseInfo.disclaimer}</p>
      </div>
    </details>
  );
}

export default memo(CaseTimeline);