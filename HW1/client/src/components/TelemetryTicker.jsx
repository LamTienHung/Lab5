import { memo } from 'react';
import { getFpsBadge, getSyncStatus } from '../lib/telemetry.js';

// Thay react-ticker (đã chết) bằng CSS @keyframes marquee + translate3d (GPU).
// Nội dung được nhân đôi: track trượt -50% rồi lặp lại → liền mạch.
function TelemetryTicker({ reel }) {
  const recorded = new Date(reel.recordedAt).toLocaleDateString('vi-VN');

  const items = [
    `PLAYER ${reel.player}`,
    `STAGE ${reel.stage}`,
    `ZONE ${reel.zone}`,
    `FPS ${reel.fps.toFixed(1)} ${getFpsBadge(reel.fps).label}`,
    `RECOIL ${reel.verticalRecoilDeg.toFixed(1)}°`,
    `SYNC ${reel.syncOffsetMs}ms ${getSyncStatus(reel.syncOffsetMs).label}`,
    `RECORDED ${recorded}`,
    `ENDORSE ${reel.endorsements}`,
  ];

  return (
    <div className="ticker">
      {/* Bản tĩnh cho trình đọc màn hình — không bị đọc lặp đi lặp lại */}
      <p className="visually-hidden">Telemetry: {items.join(', ')}</p>

      {/* Bản chạy chữ — ẩn khỏi trình đọc màn hình */}
      <div className="ticker-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <span className="ticker-group" key={copy}>
            {items.map((text) => (
              <span className="ticker-item" key={text}>{text}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

export default memo(TelemetryTicker);