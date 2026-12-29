/**
 * Resolves the client IP used as a rate-limit bucket key.
 *
 * `TRUST_PROXY` is an explicit opt-in because reading `X-Forwarded-For` from
 * an arbitrarily reachable app lets clients spoof buckets. Behind a single
 * trusted reverse proxy (for example cPanel/LiteSpeed + Passenger), enable
 * `TRUST_PROXY=true`; the proxy must overwrite or append the real client IP so
 * it is the right-most `X-Forwarded-For` entry.
 */

export interface ClientIpInput {
	clientAddress?: string | null;
	headers: Pick<Headers, "get">;
	trustProxy?: boolean;
}

export function shouldTrustProxy(
	env: Record<string, string | undefined> = process.env,
): boolean {
	const raw = env.TRUST_PROXY?.trim().toLowerCase();
	return raw === "1" || raw === "true" || raw === "yes" || raw === "on";
}

function normalizeIp(value: string | null | undefined): string | null {
	if (typeof value !== "string") return null;
	let candidate = value.trim();
	if (!candidate) return null;
	if (candidate.startsWith('"') && candidate.endsWith('"') && candidate.length >= 2) {
		candidate = candidate.slice(1, -1).trim();
	}
	if (candidate.startsWith("[")) {
		const end = candidate.indexOf("]");
		if (end > 0) candidate = candidate.slice(1, end);
	} else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
		candidate = candidate.slice(0, candidate.lastIndexOf(":"));
	}
	if (!candidate || candidate.length > 64) return null;
	if (/[\s,;\\/]/.test(candidate)) return null;
	for (let i = 0; i < candidate.length; i += 1) {
		const code = candidate.charCodeAt(i);
		if (code < 0x20 || code === 0x7f) return null;
	}
	return candidate;
}

export function resolveClientIp(input: ClientIpInput): string {
	const trustProxy = input.trustProxy ?? shouldTrustProxy();
	if (trustProxy) {
		const forwarded = input.headers.get("x-forwarded-for");
		if (forwarded) {
			const entries = forwarded
				.split(",")
				.map((entry) => normalizeIp(entry))
				.filter((entry): entry is string => Boolean(entry));
			const rightmost = entries.at(-1);
			if (rightmost) return rightmost;
		}
		const realIp = normalizeIp(input.headers.get("x-real-ip"));
		if (realIp) return realIp;
	}
	return normalizeIp(input.clientAddress) ?? "unknown";
}
