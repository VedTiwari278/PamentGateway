const Redis = require('ioredis');

let redisClient = null;
let isReady = false;

const initRedis = () => {
  const redisUrl = (process.env.REDIS_URL || '').trim();
  if (!redisUrl) {
    console.log('[Redis] REDIS_URL not set — running without Redis cache (MongoDB fallback active).');
    return null;
  }

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      lazyConnect: true,
    });

    redisClient.on('ready', () => {
      isReady = true;
      console.log('[Redis] Connected and ready for caching.');
    });

    redisClient.on('error', (err) => {
      isReady = false;
      console.warn('[Redis] Cache error (falling back to DB):', err.message);
    });

    redisClient.on('close', () => {
      isReady = false;
    });

    redisClient.connect().catch((err) => {
      isReady = false;
      console.warn('[Redis] Connection failed (falling back to DB):', err.message);
    });

    return redisClient;
  } catch (err) {
    console.warn('[Redis] Initialization skipped:', err.message);
    return null;
  }
};

const getCache = async (key) => {
  if (!redisClient || !isReady) return null;
  try {
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setCache = async (key, value, ttlSeconds = 60) => {
  if (!redisClient || !isReady) return false;
  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
};

const deleteCache = async (...keys) => {
  if (!redisClient || !isReady || keys.length === 0) return false;
  try {
    await redisClient.del(...keys);
    return true;
  } catch {
    return false;
  }
};

const deleteCacheByPattern = async (pattern) => {
  if (!redisClient || !isReady) return false;
  try {
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } while (cursor !== '0');
    return true;
  } catch {
    return false;
  }
};

module.exports = {
  initRedis,
  getCache,
  setCache,
  deleteCache,
  deleteCacheByPattern,
  isRedisReady: () => isReady,
};
