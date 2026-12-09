import { memo, useMemo } from 'react';
import { Activity, Crosshair, Timer } from 'lucide-react';
import { calcZoneDelta, getFpsBadge, getSyncStatus, formatSigned } from '../lib/telemetry.js';

// HW1 — Recoil Telemetry HUD (slide 30)
// Hiển thị fps, verticalRecoilDeg, syncOffsetMs + badge NOMINAL / MARGINAL / DESYNC.
// Mọi giá trị DERIVED trong render — không useState, không useEffect.
function RecoilTelemetryHud({ telemetry, zone }) {
  const { fps, verticalRecoilDeg, syncOffsetMs } = telemetry;

  // Regional telemetry filtering across tournament servers (slide 30)
  const regionalVariance = useMemo(
    () => calcZoneDelta(verticalRecoilDeg, zone),
    [verticalRecoilDeg, zone]
  );

  const fpsBadge = getFpsBadge(fps);
  const sync = getSyncStatus(syncOffsetMs);

  return (
    <section className="hud-overlay" aria-label="Recoil telemetry HUD">
      <dl className="hud-metrics">
        <div className={`hud-metric hud-metric--${fpsBadge.tone}`}>
          <dt>
            <Activity size={14} aria-hidden="true" /> FPS
          </dt>
          <dd>{fps.toFixed(1)}</dd>
        </div>

        <div className={`hud-metric hud-metric--${regionalVariance.withinRange ? 'ok' : 'warn'}`}>
          <dt>
            <Crosshair size={14} aria-hidden="true" /> Recoil
          </dt>
          <dd>
            {verticalRecoilDeg.toFixed(1)}°
            <small>
              {' '}
              ({formatSigned(regionalVariance.delta, '°')} vs {zone})
            </small>
          </dd>
        </div>

        <div className={`hud-metric hud-metric--${sync.tone}`}>
          <dt>
            <Timer size={14} aria-hidden="true" /> Sync
          </dt>
          <dd>
            {syncOffsetMs} ms <small>{sync.label}</small>
          </dd>
        </div>
      </dl>

      <p className={`hud-badge hud-badge--${fpsBadge.tone}`}>
        <strong>{fpsBadge.label}</strong>
        <span className="hud-badge__note"> — {fpsBadge.note}</span>
      </p>
    </section>
  );
}

export default memo(RecoilTelemetryHud);