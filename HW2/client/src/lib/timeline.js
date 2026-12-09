import { getFpsBadge, getSyncStatus, calcZoneDelta } from './telemetry.js';

// Hàm THUẦN: đối chiếu telemetry của 1 clip với dòng thời gian vụ việc.
// Dùng chung cho UI (TimelineCompare) và tool agent (compareBanTimeline).
// KHÔNG đưa ra kết luận ai đúng/sai — chỉ liệt kê quan sát khách quan từ dữ liệu.

const DAY_MS = 24 * 60 * 60 * 1000;

function findBanEvent(timeline) {
  return timeline.find((e) => /ban/i.test(e.title)) ?? null;
}

export function compareWithTimeline(telemetry, caseInfo) {
  const timeline = caseInfo?.timeline ?? [];
  const banEvent = findBanEvent(timeline);
  const recordedAt = new Date(telemetry.recordedAt);

  const daysBeforeBan = banEvent
    ? Math.round((new Date(banEvent.date) - recordedAt) / DAY_MS)
    : null;

  const fps = getFpsBadge(telemetry.fps);
  const sync = getSyncStatus(telemetry.syncOffsetMs);
  const recoil = calcZoneDelta(telemetry.verticalRecoilDeg, telemetry.zone);

  // Quan sát khách quan (không phải phán quyết)
  const observations = [];
  if (daysBeforeBan !== null) {
    observations.push(
      daysBeforeBan >= 0
        ? `Clip recorded ${daysBeforeBan} day(s) before the ban date (${banEvent.date}).`
        : `Clip recorded ${Math.abs(daysBeforeBan)} day(s) after the ban date (${banEvent.date}).`
    );
  }
  observations.push(`Frame rate ${telemetry.fps} fps → ${fps.label}.`);
  observations.push(`Handcam/game sync offset ${telemetry.syncOffsetMs} ms → ${sync.label}.`);
  observations.push(
    `Vertical recoil ${telemetry.verticalRecoilDeg}° vs ${telemetry.zone} baseline ${recoil.baseline}° ` +
      `(${recoil.percent > 0 ? '+' : ''}${recoil.percent}%) → ${recoil.withinRange ? 'within ±10%' : 'outside ±10%'}.`
  );

  const flags = [];
  if (fps.label !== 'NOMINAL') flags.push(`fps:${fps.label}`);
  if (sync.label !== 'SYNCED') flags.push(`sync:${sync.label}`);
  if (!recoil.withinRange) flags.push('recoil:OUT_OF_RANGE');

  return {
    reelId: telemetry.reelId,
    player: telemetry.player,
    stage: telemetry.stage,
    recordedAt: telemetry.recordedAt,
    banDate: banEvent?.date ?? null,
    daysBeforeBan,
    recordedBeforeBan: daysBeforeBan !== null ? daysBeforeBan >= 0 : null,
    evidenceQuality: flags.length === 0 ? 'usable' : 'needs-review',
    flags,
    observations,
    // Mốc thời gian liên quan, sắp theo ngày
    relatedEvents: timeline
      .map((e) => ({ date: e.date, title: e.title, source: e.source }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    disclaimer: caseInfo?.disclaimer ?? 'Scenario data for educational use.',
  };
}