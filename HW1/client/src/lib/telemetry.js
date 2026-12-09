// Hàm THUẦN tính toán telemetry cho HUD (slide 30) — không side-effect, dễ test.

// Ngưỡng FPS theo HUD contract
// NOMINAL: 60fps ± 1%  (>= 59.4) · MARGINAL: 55–59.4 · DESYNC: < 55
export function getFpsBadge(fps) {
  if (fps >= 59.4) return { label: 'NOMINAL', tone: 'ok', note: '60fps ± 1% — verified' };
  if (fps >= 55) return { label: 'MARGINAL', tone: 'warn', note: 'Frame jitter tolerance zone' };
  return { label: 'DESYNC', tone: 'bad', note: 'Audio-video sync invalidation threshold' };
}

// Độ giật dọc tham chiếu theo vùng server (giá trị MẪU phục vụ bài lab)
export const ZONE_BASELINE_RECOIL = Object.freeze({
  SEA: 14.5,
  KR: 14.0,
  EU: 15.0,
  NA: 14.8,
});

// Chênh lệch recoil so với mức tham chiếu của vùng (slide 30: calcZoneDelta)
export function calcZoneDelta(verticalRecoilDeg, zone) {
  const baseline = ZONE_BASELINE_RECOIL[zone] ?? ZONE_BASELINE_RECOIL.SEA;
  const delta = verticalRecoilDeg - baseline;
  const percent = (delta / baseline) * 100;
  return {
    baseline,
    delta: Number(delta.toFixed(1)),
    percent: Number(percent.toFixed(1)),
    // |Δ| <= 10% coi là trong biên độ bình thường của tay người
    withinRange: Math.abs(percent) <= 10,
  };
}

// Độ lệch đồng bộ handcam ↔ game
export function getSyncStatus(syncOffsetMs) {
  if (syncOffsetMs <= 5) return { label: 'SYNCED', tone: 'ok' };
  if (syncOffsetMs <= 10) return { label: 'DRIFT', tone: 'warn' };
  return { label: 'DESYNC', tone: 'bad' };
}

export function formatSigned(value, unit = '') {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value}${unit}`;
}