// Dữ liệu vụ việc cho HW1 — LẤY THEO ĐỀ BÀI LAB 5 (kịch bản giả định phục vụ học tập).
// Không phải dữ liệu thật về cá nhân/tổ chức. Mỗi mục ghi rõ nguồn = "Lab 5 brief".

export const CASE_META = Object.freeze({
  caseId: 'justice-himass-tanvuu',
  title: '#JusticeForHimassTanVuu — Evidence Archive',
  disclaimer: 'Scenario data from the UIT S3T Lab 5 brief. For educational use only.',
  players: ['Himass', 'TanVuu'],
});

// Mốc thời gian vụ việc (theo slide 13, 19 của đề)
export const CASE_TIMELINE = Object.freeze([
  {
    id: 'tl-01',
    date: '2026-09-23',
    title: 'Ban announced',
    detail: 'Accounts of players Himass and TanVuu are banned (scenario per lab brief).',
    source: 'Lab 5 brief — Homework 1',
  },
  {
    id: 'tl-02',
    date: '2026-09-25',
    title: 'Community requests handcam verification',
    detail: 'Community asks for full 60fps handcam telemetry review (scenario per lab brief).',
    source: 'Lab 5 brief — Sprint 2',
  },
  {
    id: 'tl-03',
    date: '2026-10-01',
    title: 'Viewership impact reported',
    detail: 'Tournament viewership reported down 66% following sanctions (scenario per lab brief).',
    source: 'Lab 5 brief — Sprint 2',
  },
  {
    id: 'tl-04',
    date: '2026-10-05',
    title: 'Evidence archive opened',
    detail: 'Handcam POV clips with recoil & sync telemetry published for public endorsement.',
    source: 'Lab 5 brief — Homework 1',
  },
]);

// Dữ liệu seed cho reels: telemetry mẫu (fps, recoil, sync) + vùng server thi đấu
export const REEL_SEED = Object.freeze([
  { player: 'Himass', title: 'Handcam POV — Spray control M416',   stage: 'Group Stage', zone: 'SEA', fps: 60.0, verticalRecoilDeg: 14.2, syncOffsetMs: 0,  recordedAt: '2026-09-12' },
  { player: 'TanVuu', title: 'Handcam POV — Beryl M762 long range', stage: 'Group Stage', zone: 'SEA', fps: 59.8, verticalRecoilDeg: 16.9, syncOffsetMs: 4,  recordedAt: '2026-09-12' },
  { player: 'Himass', title: 'Desk cam — Mouse movement sync',      stage: 'Semi Final',  zone: 'KR',  fps: 60.0, verticalRecoilDeg: 13.8, syncOffsetMs: 2,  recordedAt: '2026-09-18' },
  { player: 'TanVuu', title: 'Handcam POV — AUG close quarters',    stage: 'Semi Final',  zone: 'KR',  fps: 57.6, verticalRecoilDeg: 12.4, syncOffsetMs: 6,  recordedAt: '2026-09-18' },
  { player: 'Himass', title: 'Full-round handcam — Erangel R3',     stage: 'Grand Final', zone: 'EU',  fps: 60.0, verticalRecoilDeg: 15.1, syncOffsetMs: 1,  recordedAt: '2026-09-21' },
  { player: 'TanVuu', title: 'Handcam POV — Final circle clutch',   stage: 'Grand Final', zone: 'EU',  fps: 54.2, verticalRecoilDeg: 14.7, syncOffsetMs: 14, recordedAt: '2026-09-21' },
]);