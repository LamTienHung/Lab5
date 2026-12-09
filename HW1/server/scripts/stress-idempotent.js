// HW1 — Stress test IDEMPOTENT ENDORSE
// Test A: CÙNG 1 người bắn N request đồng thời → chỉ +1, (N-1) × 409
// Test B: K người KHÁC NHAU bắn đồng thời   → +K, không mất lượt (atomic $inc)
// Chạy: npm run stress -- <reelId> [N] [K]

import { adminAuth } from '../lib/firebaseAdmin.js';

const BASE = `http://127.0.0.1:${process.env.PORT || 4000}/api/v2/reels`;
const API_KEY = process.env.FIREBASE_WEB_API_KEY;
const [reelId, nArg, kArg] = process.argv.slice(2);
const N = Number(nArg) || 50;
const K = Number(kArg) || 5;

if (!reelId) {
  console.error('Thiếu reelId. Ví dụ: npm run stress -- 6b18ce2acb3eb5f12b1ddf9f 50 5');
  process.exit(1);
}
if (!API_KEY) {
  console.error('Thiếu FIREBASE_WEB_API_KEY trong .env');
  process.exit(1);
}

// Tạo ID token cho tài khoản test: custom token (Admin SDK) → đổi lấy ID token (Identity Toolkit)
async function idTokenFor(uid) {
  const customToken = await adminAuth.createCustomToken(uid);
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(`Không lấy được ID token: ${data.error?.message}`);
  return data.idToken;
}

async function getCount() {
  const res = await fetch(`${BASE}/${reelId}`);
  if (!res.ok) throw new Error(`GET reel thất bại: HTTP ${res.status}`);
  return (await res.json()).endorsements;
}

const endorse = (token) =>
  fetch(`${BASE}/${reelId}/endorse`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.status);

function tally(statuses) {
  return statuses.reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {});
}

const runId = Date.now();
let allPass = true;

// ---------- Test A: cùng 1 người ----------
console.log(`\n=== Test A: 1 người × ${N} request đồng thời ===`);
const tokenA = await idTokenFor(`stress-a-${runId}`);
const beforeA = await getCount();
const statusesA = await Promise.all(Array.from({ length: N }, () => endorse(tokenA)));
const afterA = await getCount();
const tA = tally(statusesA);

console.log(`Trước: ${beforeA} → Sau: ${afterA} (Δ = ${afterA - beforeA})`);
console.log('Status:', tA);
const passA = afterA - beforeA === 1 && tA[200] === 1 && tA[409] === N - 1;
console.log(passA ? '✅ PASS — chỉ +1, còn lại 409 Conflict' : '❌ FAIL');
allPass &&= passA;

// ---------- Test B: K người khác nhau ----------
console.log(`\n=== Test B: ${K} người khác nhau × 1 request đồng thời ===`);
const tokensB = await Promise.all(Array.from({ length: K }, (_, i) => idTokenFor(`stress-b${i}-${runId}`)));
const beforeB = await getCount();
const statusesB = await Promise.all(tokensB.map(endorse));
const afterB = await getCount();
const tB = tally(statusesB);

console.log(`Trước: ${beforeB} → Sau: ${afterB} (Δ = ${afterB - beforeB})`);
console.log('Status:', tB);
const passB = afterB - beforeB === K && tB[200] === K;
console.log(passB ? `✅ PASS — đúng +${K}, không mất lượt` : '❌ FAIL');
allPass &&= passB;

// ---------- Test C: không token ----------
console.log('\n=== Test C: không có token ===');
const statusC = await fetch(`${BASE}/${reelId}/endorse`, { method: 'PATCH' }).then((r) => r.status);
const passC = statusC === 401;
console.log(`Status: ${statusC}`, passC ? '✅ PASS — 401' : '❌ FAIL');
allPass &&= passC;

console.log(`\n${allPass ? '✅ TẤT CẢ PASS' : '❌ CÓ TEST FAIL'}`);
process.exit(allPass ? 0 : 1);