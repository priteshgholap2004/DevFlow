export function createRateLimiter({
    windowMs = 15 * 60 * 1000,
    max = 200,
    message = "Too many requests, please try again later.",
    skip = () => false,
} = {}) {
    const hits = new Map();

    // Periodically prune expired buckets so memory stays bounded
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt <= now) {
                hits.delete(key);
            }
        }
    }, windowMs);

    if (typeof cleanupTimer.unref === "function") {
        cleanupTimer.unref();
    }

    return (req, res, next) => {
        if (skip(req)) {
            return next();
        }

        const now = Date.now();
        const key = req.ip || req.socket?.remoteAddress || "unknown";
        let entry = hits.get(key);

        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;

        const remaining = Math.max(0, max - entry.count);
        const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

        res.setHeader("RateLimit-Limit", String(max));
        res.setHeader("RateLimit-Remaining", String(remaining));
        res.setHeader("RateLimit-Reset", String(resetSeconds));

        if (entry.count > max) {
            res.setHeader("Retry-After", String(resetSeconds));
            return res.status(429).json({
                success: false,
                message,
            });
        }

        next();
    };
}
