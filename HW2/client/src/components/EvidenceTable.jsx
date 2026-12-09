import { memo } from 'react';
import { GitCompare } from 'lucide-react';
import { useAppState, useAppDispatch } from '../context/hooks.js';
import { ActionTypes } from '../context/appReducer.js';
import { getFpsBadge, getSyncStatus, calcZoneDelta, formatSigned } from '../lib/telemetry.js';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

// Giao diện NGƯỜI tương ứng tool queryEvidenceTelemetry
function TelemetryRow({ reel, selected }) {
  const dispatch = useAppDispatch();
  const fps = getFpsBadge(reel.fps);
  const sync = getSyncStatus(reel.syncOffsetMs);
  const recoil = calcZoneDelta(reel.verticalRecoilDeg, reel.zone);

  return (
    <tr className={selected ? 'row--selected' : undefined}>
      <th scope="row">
        <span className={`player-tag player-tag--${reel.player.toLowerCase()}`}>{reel.player}</span>
      </th>
      <td>{reel.stage}</td>
      <td>{reel.zone}</td>
      <td><time dateTime={reel.recordedAt}>{dateFormat.format(new Date(reel.recordedAt))}</time></td>
      <td className="num">
        {reel.fps.toFixed(1)} <span className={`badge badge--${fps.tone}`}>{fps.label}</span>
      </td>
      <td className="num">
        {reel.verticalRecoilDeg.toFixed(1)}°{' '}
        <small className={recoil.withinRange ? 'text-ok' : 'text-warn'}>
          ({formatSigned(recoil.delta, '°')})
        </small>
      </td>
      <td className="num">
        {reel.syncOffsetMs} ms <span className={`badge badge--${sync.tone}`}>{sync.label}</span>
      </td>
      <td>
        <button
          type="button"
          className="icon-btn"
          aria-pressed={selected}
          aria-label={`So sánh mốc thời gian cho clip ${reel.player} ${reel.stage}`}
          title="So sánh với dòng thời gian"
          onClick={() => dispatch({ type: ActionTypes.SELECT_REEL, payload: reel._id })}
        >
          <GitCompare size={18} aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}

const MemoRow = memo(TelemetryRow);

export default function EvidenceTable() {
  const { reels, reelsStatus, selectedReelId } = useAppState();

  if (reelsStatus === 'loading') return <p className="panel-message" role="status">Đang tải telemetry…</p>;
  if (reelsStatus === 'error') {
    return <p className="panel-message" role="alert">Không tải được dữ liệu. Kiểm tra server HW2 (cổng 4000).</p>;
  }

  return (
    <section className="panel" aria-labelledby="evidence-heading">
      <h2 id="evidence-heading" className="panel__title">Telemetry bằng chứng</h2>
      <div className="table-wrap" tabIndex={0} aria-label="Bảng telemetry, cuộn ngang được">
        <table className="data-table">
          <caption className="visually-hidden">
            Telemetry FPS, độ giật dọc và độ lệch đồng bộ của {reels.length} clip handcam
          </caption>
          <thead>
            <tr>
              <th scope="col">Tuyển thủ</th>
              <th scope="col">Vòng</th>
              <th scope="col">Vùng</th>
              <th scope="col">Ngày quay</th>
              <th scope="col">FPS</th>
              <th scope="col">Recoil (Δ vùng)</th>
              <th scope="col">Sync</th>
              <th scope="col"><span className="visually-hidden">So sánh</span></th>
            </tr>
          </thead>
          <tbody>
            {reels.map((reel) => (
              <MemoRow key={reel._id} reel={reel} selected={reel._id === selectedReelId} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}