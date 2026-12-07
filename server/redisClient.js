import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL;
let redis = null;
let redisStatus = 'disabled';

// In-memory fallback for local dev when REDIS_URL is not set
const memoryRateLimits = new Map();

if (REDIS_URL) {
  redis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
    retryStrategy: (times) => Math.min(times * 200, 5000),
  });

  redis.on('ready', () => {
    redisStatus = 'connected';
    console.log('✅ Connected to Redis');
  });
  redis.on('error', (err) => {
    redisStatus = 'error';
    console.error('❌ Redis error:', err.message);
  });
  redis.on('close', () => {
    redisStatus = 'disconnected';
  });
}

export function getRedisStatus() {
  return redisStatus;
}

export async function cacheGet(key) {
  if (!redis || redisStatus !== 'connected') return null;
  try {
    const val = await redis.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  if (!redis || redisStatus !== 'connected') return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // non-fatal
  }
}

export async function cacheDel(key) {
  if (!redis || redisStatus !== 'connected') return;
  try {
    await redis.del(key);
  } catch {
    // non-fatal
  }
}

/**
 * Distributed rate limiter backed by Redis (falls back to memory locally).
 */
export async function checkRateLimit(key, limit = 100, windowSeconds = 60) {
  if (redis && redisStatus === 'connected') {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSeconds);
      }
      return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
    } catch {
      return { allowed: true, remaining: limit };
    }
  }

  const now = Date.now();
  const entry = memoryRateLimits.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryRateLimits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1 };
  }
  entry.count += 1;
  return { allowed: entry.count <= limit, remaining: Math.max(0, limit - entry.count) };
}
