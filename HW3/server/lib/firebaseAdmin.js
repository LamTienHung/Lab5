import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// firebase-admin v13 — modular imports
// Nạp service account theo 2 cách:
//   1. FIREBASE_SERVICE_ACCOUNT_BASE64 — production (Render): JSON mã hoá base64, 1 dòng
//   2. FIREBASE_SERVICE_ACCOUNT_PATH   — local: đường dẫn file .json (gitignored)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

function loadServiceAccount() {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
  if (b64) {
    try {
      return JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_BASE64 không phải JSON base64 hợp lệ.');
    }
  }

  const relPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!relPath) {
    throw new Error('Thiếu FIREBASE_SERVICE_ACCOUNT_BASE64 hoặc FIREBASE_SERVICE_ACCOUNT_PATH.');
  }

  const absPath = path.resolve(SERVER_ROOT, relPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Không tìm thấy file service account: ${absPath}`);
  }
  return JSON.parse(fs.readFileSync(absPath, 'utf8'));
}

const app = getApps()[0] ?? initializeApp({ credential: cert(loadServiceAccount()) });

export const adminAuth = getAuth(app);