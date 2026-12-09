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
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

// ---------- Đọc (dùng chung cho UI người & tool agent) ----------
export function fetchReels({ signal, player, stage } = {}) {
  const qs = new URLSearchParams();
  if (player) qs.set('player', player);
  if (stage) qs.set('stage', stage);
  const query = qs.toString();
  return request(`/api/v2/reels${query ? `?${query}` : ''}`, { signal });
}

export function fetchTelemetry(reelId, { signal } = {}) {
  return request(`/api/v2/reels/${encodeURIComponent(reelId)}/telemetry`, { signal });
}

export function fetchCase({ signal } = {}) {
  return request('/api/v2/case', { signal });
}

// ---------- Ghi: bản nháp kháng nghị (cần đăng nhập) ----------
// origin: 'human' (form) | 'agent' (WebMCP, đã qua consent)
export async function createAppealDraft(payload, origin) {
  return request('/api/v2/appeals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
    body: JSON.stringify({ ...payload, origin }),
  });
}

export async function fetchMyDrafts({ signal } = {}) {
  return request('/api/v2/appeals/mine', { signal, headers: await authHeader() });
}