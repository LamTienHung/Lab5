import express from 'express';
import cors from 'cors';
import { connectDB, disconnectDB } from './db.js';
import reelsRouter from './routes/reels.js';
import meRouter from './routes/me.js';
import appealsRouter from './routes/appeals.js';
import { CASE_META, CASE_TIMELINE } from './data/caseTimeline.js';
import { rateLimit } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const PORT = Number(process.env.PORT) || 4000;
const READ_LIMIT = Number(process.env.READ_RATE_LIMIT_PER_MIN) || 100;

const app = express();

// req.ip đúng cả khi chạy sau proxy (Vite dev proxy / Render khi deploy)
app.set('trust proxy', 1);

// ---------- Middleware ----------
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

// Giới hạn API ĐỌC (người dùng + AI agent): 100 req/min/IP — slide 31
const readLimiter = rateLimit({ limit: READ_LIMIT, windowMs: 60_000, name: 'read' });
app.use('/api/v2', (req, res, next) => (req.method === 'GET' ? readLimiter(req, res, next) : next()));

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Dữ liệu vụ việc + mốc thời gian (theo đề bài)
app.get('/api/v2/case', (req, res) => {
  res.json({ ...CASE_META, timeline: CASE_TIMELINE });
});

app.use('/api/v2/reels', reelsRouter);
app.use('/api/v2/me', meRouter);
app.use('/api/v2/appeals', appealsRouter);

// ---------- Error handling (luôn đặt cuối) ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Start ----------
async function start() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`[server] http://localhost:${PORT} (read limit ${READ_LIMIT}/min)`);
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