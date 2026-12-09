// Giới hạn tần suất (fixed window) theo IP — không cần thư viện ngoài.
// Slide 31: read-only tools chạy tự động trong giới hạn 100 req/min.
// Lưu ý: bộ đếm nằm trong RAM của 1 process — đủ cho lab; production nhiều máy chủ cần Redis.

export function rateLimit({ limit = 100, windowMs = 60_000, name = 'api' } = {}) {
  const hits = new Map(); // ip → { count, resetAt }

  // Dọn mục hết hạn định kỳ để Map không phình to
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  sweeper.unref(); // không giữ process sống khi tắt server

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const key = req.ip || 'unknown';

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    const remaining = Math.max(0, limit - entry.count);
    const resetSec = Math.ceil((entry.resetAt - now) / 1000);

    // Header chuẩn để agent tự điều chỉnh tốc độ
    res.set('RateLimit-Limit', String(limit));
    res.set('RateLimit-Remaining', String(remaining));
    res.set('RateLimit-Reset', String(resetSec));

    if (entry.count > limit) {
      res.set('Retry-After', String(resetSec));
      return res.status(429).json({
        error: 'Too Many Requests',
        scope: name,
        limit,
        retryAfterSeconds: resetSec,
      });
    }

    next();
  };
}