import { auth } from './firebase.js';

// Local: VITE_API_BASE_URL trống → '' → gọi '/api/...' qua Vite proxy
// Production: 'https://<server>.onrender.com' → gọi thẳng server Render
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { Accept: 'application/json', ...options.headers },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.error || `HTTP ${res.status}`);
    error.status = res.status;
    error.details = data?.details;
    throw error;
  }
  return data;
}

// Danh sách phòng (lấy từ server, không hardcode ở client)
export function fetchRooms({ signal } = {}) {
  return request('/api/v2/rooms', { signal });
}

// Lịch sử tin nhắn (cũ → mới)
export function fetchMessages(roomId, { signal, limit = 50 } = {}) {
  return request(`/api/v2/rooms/${encodeURIComponent(roomId)}/messages?limit=${limit}`, { signal });
}

// Gửi tin — Firebase ID token trong header Authorization
export async function postMessage(roomId, text) {
  const user = auth.currentUser;
  if (!user) {
    const error = new Error('Bạn cần đăng nhập để gửi tin nhắn.');
    error.status = 401;
    throw error;
  }

  const token = await user.getIdToken(); // tự làm mới khi sắp hết hạn

  return request(`/api/v2/rooms/${encodeURIComponent(roomId)}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text }),
  });
}

// Đánh thức server Render (free tier ngủ sau ~15 phút)
export function pingHealth({ signal } = {}) {
  return request('/api/health', { signal });
}