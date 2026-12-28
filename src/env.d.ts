declare namespace App {
	interface Locals {
		/** Per-request nonce for the public Content-Security-Policy. */
		cspNonce?: string;
		/** Safe authenticated user, set only after server-side session check. */
		authUser?: {
			id: string;
			email: string;
			role: "admin" | "editor";
			isActive: boolean;
		};
		/** Active session id from the database, when authenticated. */
		sessionId?: string;
	}
}
