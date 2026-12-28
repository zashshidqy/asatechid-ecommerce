/**
 * Detects PostgreSQL unique constraint violations without exposing constraint
 * names or driver details to API clients.
 */
export function isUniqueViolation(error: unknown): boolean {
	if (typeof error !== "object" || error === null) return false;
	return (error as { code?: unknown }).code === "23505";
}
