import { createHmac } from 'node:crypto';

// HMAC-SHA256 với chuỗi bí mật (pepper) chỉ server biết.
// → Không thể dò ngược hash ra uid / IP dù biết thuật toán.
const SALT = process.env.VOTER_HASH_SALT;

if (!SALT || SALT.length < 32 || SALT.startsWith('change-me')) {
  throw new Error(
    'VOTER_HASH_SALT chưa được đặt hoặc quá ngắn (>= 32 ký tự). Tạo bằng: ' +
      `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
  );
}

function hmac(value) {
  return createHmac('sha256', SALT).update(value).digest('hex');
}

// Khoá idempotent: 1 tài khoản = 1 hash (không phụ thuộc mạng)
export function computeVoterHash(uid) {
  if (!uid) throw new Error('computeVoterHash: thiếu uid');
  return hmac(`uid:${uid}`);
}

// Hash IP — chỉ dùng để phát hiện lạm dụng, không lưu IP gốc
export function computeIpHash(ip) {
  return hmac(`ip:${ip || 'unknown'}`);
}

// Lấy IP client (server.js bật 'trust proxy' nên req.ip đúng cả khi đứng sau proxy)
export function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}