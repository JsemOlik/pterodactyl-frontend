import type { Access, AdminPermissions } from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";

/** An admin area a role can grant, or `root` for what only root admins may do. */
export type AdminArea =
	| Exclude<keyof AdminPermissions, "access_servers">
	| "root";

const rank: Record<Access, number> = { none: 0, read: 1, write: 2 };

export interface AdminAccess {
	/** Whether the user sees the admin area at all. */
	any: boolean;
	root: boolean;
	can: (area: AdminArea, level?: "read" | "write") => boolean;
}

export function adminAccess(account: {
	root_admin: boolean;
	admin?: AdminPermissions | null;
}): AdminAccess {
	const permissions = account.admin ?? null;
	return {
		any: permissions !== null,
		root: account.root_admin,
		can: (area, level = "read") => {
			if (account.root_admin) return true;
			if (area === "root" || !permissions) return false;
			return rank[permissions[area] ?? "none"] >= rank[level];
		},
	};
}

/** What the signed-in user may do in the admin area. The backend enforces it; this only hides what they can't use. */
export function useAdminAccess(): AdminAccess {
	return adminAccess(useAccount());
}
