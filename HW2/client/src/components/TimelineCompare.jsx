import { useMemo } from 'react';
import { CalendarClock, ShieldCheck, ShieldAlert } from 'lucide-react';
import { useAppState } from '../context/hooks.js';
import { compareWithTimeline } from '../lib/timeline.js';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const FLAG_LABEL = {
  'fps:MARGINAL': 'FPS dao động (55–59.4)',
  'fps:DESYNC': 'FPS dưới 55 — mất đồng bộ hình/tiếng',
  'sync:DRIFT': 'Lệch đồng bộ 6–10 ms',
  'sync:DESYNC': 'Lệch đồng bộ > 10 ms',
  'recoil:OUT_OF_RANGE': 'Độ giật lệch quá ±10% so với vùng',
};

// Giao diện NGƯỜI tương ứng tool compareBanTimeline — cùng hàm thuần compareWithTimeline
export default function TimelineCompare() {
  const { reels, caseInfo, selectedReelId } = useAppState();
  const reel = reels.find((r) => r._id === selectedReelId);

  // Derived — tính trong render, không useEffect
  const result = useMemo(() => {
    if (!reel || !caseInfo) return null;
    return compareWithTimeline({ ...reel, reelId: reel._id }, caseInfo);
  }, [reel, caseInfo]);

  if (!result) {
    return <p className="panel-message">Chọn một clip trong bảng để so sánh với dòng thời gian.</p>;
  }

  const usable = result.evidenceQuality === 'usable';
  const QualityIcon = usable ? ShieldCheck : ShieldAlert;

  return (
    <section className="panel" aria-labelledby="compare-heading">
      <h2 id="compare-heading" className="panel__title">
        <CalendarClock size={18} aria-hidden="true" /> So sánh với dòng thời gian
      </h2>

      <p className="compare-subject">
        <span className={`player-tag player-tag--${result.player.toLowerCase()}`}>{result.player}</span>{' '}
        {result.stage} · quay ngày{' '}
        <time dateTime={result.recordedAt}>{dateFormat.format(new Date(result.recordedAt))}</time>
      </p>

      <dl className="compare-facts">
        <div>
          <dt>So với ngày cấm</dt>
          <dd>
            {result.daysBeforeBan === null
              ? 'Không có dữ liệu'
              : result.daysBeforeBan >= 0
                ? `Quay trước ${result.daysBeforeBan} ngày`
                : `Quay sau ${Math.abs(result.daysBeforeBan)} ngày`}
          </dd>
        </div>
        <div>
          <dt>Chất lượng bằng chứng</dt>
          <dd className={usable ? 'text-ok' : 'text-warn'}>
            <QualityIcon size={16} aria-hidden="true" /> {usable ? 'Dùng được' : 'Cần xem xét thêm'}
          </dd>
        </div>
      </dl>

      {result.flags.length > 0 && (
        <ul className="flag-list" aria-label="Điểm cần xem xét">
          {result.flags.map((f) => (
            <li key={f}>{FLAG_LABEL[f] ?? f}</li>
          ))}
        </ul>
      )}

      <ol className="mini-timeline" aria-label="Các mốc thời gian vụ việc">
        {result.relatedEvents.map((e) => (
          <li key={`${e.date}-${e.title}`} className={e.date === result.banDate ? 'is-ban' : undefined}>
            <time dateTime={e.date}>{dateFormat.format(new Date(e.date))}</time> {e.title}
          </li>
        ))}
      </ol>

      <p className="disclaimer">
        Chỉ là quan sát từ dữ liệu, không phải kết luận. {result.disclaimer}
      </p>
    </section>
  );
}