import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from './db.js';
import reelsRouter from './routes/reels.js';
import meRouter from './routes/me.js';
import { CASE_META, CASE_TIMELINE } from './data/caseTimeline.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;

const app = express();

// req.ip đúng cả khi chạy sau proxy (Vite dev proxy / Render khi deploy)
app.set('trust proxy', 1);

// ---------- Middleware ----------
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

// Video mẫu: HW1/server/media/*.mp4 → /media/<tên file>
app.use('/media', express.static(path.join(__dirname, 'media'), { maxAge: '1h' }));

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Dữ liệu vụ việc (tĩnh, theo đề bài)
app.get('/api/v2/case', (req, res) => {
  res.json({ ...CASE_META, timeline: CASE_TIMELINE });
});

app.use('/api/v2/reels', reelsRouter);
app.use('/api/v2/me', meRouter);

// ---------- Error handling (luôn đặt cuối) ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Start ----------
async function start() {
  try {
    await connectDB(); // kiểm tra luôn replica set (cần cho transaction)

    const server = app.listen(PORT, () => {
      console.log(`[server] http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] ${signal} → shutting down...`);
      server.close();
      await disconnectDB();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();