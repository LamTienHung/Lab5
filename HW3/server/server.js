import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from './db.js';
import roomsRouter from './routes/rooms.js';
import { startMessageStream, stopMessageStream } from './changeStream.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// Render cấp PORT qua biến môi trường; local dùng 4001
const PORT = Number(process.env.PORT) || 4001;

// Nhiều origin, phân tách bằng dấu phẩy (localhost + domain Vercel)
const ALLOWED_ORIGINS = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1); // Render đứng sau proxy

// ---------- Middleware ----------
app.use(
  cors({
    origin(origin, callback) {
      // Không có Origin (curl, health check của Render) → cho qua
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      return callback(Object.assign(new Error(`Origin not allowed: ${origin}`), { status: 403 }));
    },
  })
);
app.use(express.json({ limit: '20kb' }));

// ---------- Routes ----------
// Health check: Render dùng để biết service đã sẵn sàng; cũng để "đánh thức" server trước khi demo
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    db: dbReady ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
});

app.use('/api/v2/rooms', roomsRouter);

// ---------- Error handling ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Start ----------
async function start() {
  try {
    await connectDB();        // kiểm tra replica set (local rs0 / Atlas)
    startMessageStream();     // scoped change stream → Pusher

    const server = app.listen(PORT, () => {
      console.log(`[server] listening on :${PORT}`);
      console.log(`[server] allowed origins: ${ALLOWED_ORIGINS.join(', ')}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] ${signal} → shutting down...`);
      server.close();
      await stopMessageStream();
      await disconnectDB();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown); // Render gửi SIGTERM khi redeploy
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();