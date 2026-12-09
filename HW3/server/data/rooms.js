// Danh sách phòng chat — NGUỒN DUY NHẤT phía server (theo slide 21, 32).
// Client lấy danh sách qua GET /api/v2/rooms, không hardcode.

export const ROOMS = Object.freeze([
  Object.freeze({
    id: 'justice-appeal',
    name: 'Community Appeal Hub',
    tag: '#JusticeForHimassTanVuu',
    description: 'Xác minh bằng chứng handcam & telemetry cho kháng nghị cộng đồng.',
  }),
  Object.freeze({
    id: 'hen-ho',
    name: 'Hẹn Hò Nhưng Không Yêu',
    tag: '#TacticalRoom',
    description: 'Phòng thảo luận chiến thuật (theo kịch bản đề bài).',
  }),
]);

export const ROOM_IDS = Object.freeze(ROOMS.map((r) => r.id));

export function isValidRoom(roomId) {
  return ROOM_IDS.includes(String(roomId ?? '').toLowerCase());
}