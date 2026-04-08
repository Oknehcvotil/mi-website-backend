const createRateLimitMiddleware = ({ max, windowMs }) => {
  const store = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();

    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
  }, windowMs);

  cleanupTimer.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const currentEntry = store.get(key);

    if (!currentEntry || currentEntry.resetAt <= now) {
      store.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      next();
      return;
    }

    if (currentEntry.count >= max) {
      res.set("Retry-After", Math.ceil((currentEntry.resetAt - now) / 1000));
      res.status(429).json({
        success: false,
        message: "Too many requests. Try again later.",
      });
      return;
    }

    currentEntry.count += 1;
    next();
  };
};

module.exports = {
  createRateLimitMiddleware,
};
