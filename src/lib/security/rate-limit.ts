export interface RateLimitOptions {
	/** Maximum accepted requests inside one window for each key. */
	limit: number;
	windowMs: number;
	/** Upper bound on tracked keys to keep memory use predictable. */
	maxKeys?: number;
}

export interface RateLimitResult {
	allowed: boolean;
	remaining: number;
	retryAfterSeconds: number;
}

interface Bucket {
	count: number;
	resetAt: number;
}

/**
 * Small fixed-window limiter suitable for a single cPanel/Passenger process.
 * It is an in-memory abuse guard, not a distributed quota store.
 */
export function createRateLimiter(options: RateLimitOptions) {
	const limit = Math.max(1, Math.trunc(options.limit));
	const windowMs = Math.max(1, Math.trunc(options.windowMs));
	const maxKeys = Math.max(1, Math.trunc(options.maxKeys ?? 5000));
	const buckets = new Map<string, Bucket>();

	function prune(now: number): void {
		for (const [key, bucket] of buckets) {
			if (bucket.resetAt <= now) buckets.delete(key);
		}
		while (buckets.size >= maxKeys) {
			const oldestKey = buckets.keys().next().value;
			if (oldestKey === undefined) break;
			buckets.delete(oldestKey);
		}
	}

	function check(key: string, now: number = Date.now()): RateLimitResult {
		const normalizedKey = key || "unknown";
		let bucket = buckets.get(normalizedKey);
		if (!bucket || bucket.resetAt <= now) {
			if (buckets.size >= maxKeys) prune(now);
			bucket = { count: 0, resetAt: now + windowMs };
			buckets.set(normalizedKey, bucket);
		}

		bucket.count += 1;
		if (bucket.count > limit) {
			return {
				allowed: false,
				remaining: 0,
				retryAfterSeconds: Math.max(
					1,
					Math.ceil((bucket.resetAt - now) / 1000),
				),
			};
		}

		return {
			allowed: true,
			remaining: limit - bucket.count,
			retryAfterSeconds: 0,
		};
	}

	return { check, prune };
}

export type RateLimiter = ReturnType<typeof createRateLimiter>;
