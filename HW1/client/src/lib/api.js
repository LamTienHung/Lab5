import { auth } from './firebase.js';

async function request(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { Accept: 'application/json', ...options.headers },
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.error || `HTTP ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

async function authHeader() {
  const user = auth.currentUser;
  if (!user) {
    const error = new Error('Bạn cần đăng nhập.');
    error.status = 401;
    throw error;
  }
  // getIdToken() tự làm mới khi token sắp hết hạn
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

// Lấy TOÀN BỘ reels 1 lần — lọc player/stage làm ở client (derived, zero-effect)
export function fetchReels({ signal } = {}) {
  return request('/api/v2/reels', { signal });
}

// Dữ liệu vụ việc + mốc thời gian
export function fetchCase({ signal } = {}) {
  return request('/api/v2/case', { signal });
}

// Danh sách reel người dùng đã ủng hộ → { reelIds: [...] }
export async function fetchMyEndorsements({ signal } = {}) {
  return request('/api/v2/me/endorsements', { signal, headers: await authHeader() });
}

// Endorse idempotent:
// 200 → { status: 'endorsed', endorsements }
// 409 → { status: 'already',  endorsements }  (KHÔNG coi là lỗi — đã ủng hộ trước đó)
export async function endorseReel(id) {
  try {
    const data = await request(`/api/v2/reels/${encodeURIComponent(id)}/endorse`, {
      method: 'PATCH',
      headers: await authHeader(),
    });
    return { status: 'endorsed', endorsements: data.reel.endorsements };
  } catch (err) {
    if (err.status === 409) {
      return { status: 'already', endorsements: err.data?.endorsements ?? null };
    }
    throw err;
  }
}