export type AuthRole = "admin" | "editor";

export interface RoleCarrier {
	role: string;
	isActive: boolean;
}

export function isAdminRole(role: string): role is "admin" {
	return role === "admin";
}

export function isStaffRole(role: string): role is AuthRole {
	return role === "admin" || role === "editor";
}

/** Any active staff account may enter the admin shell. */
export function canAccessAdmin(user: RoleCarrier | null | undefined): boolean {
	return Boolean(user?.isActive && isStaffRole(user.role));
}

/** Sensitive admin actions still require the admin role explicitly. */
export function canPerformAdminActions(
	user: RoleCarrier | null | undefined,
): boolean {
	return Boolean(user?.isActive && isAdminRole(user.role));
}
