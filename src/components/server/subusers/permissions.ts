import type {
	Capability,
	MyServer,
	Permission,
} from "#/api/generated/types.gen";
import { can } from "#/components/server/status";

/**
 * The permissions a subuser can be given, by area. `websocket.connect` isn't
 * here: the backend always adds it, since the console needs it.
 */
export const permissionGroups = [
	{
		key: "control",
		permissions: [
			"control.console",
			"control.start",
			"control.stop",
			"control.restart",
		],
	},
	{
		key: "user",
		permissions: ["user.create", "user.read", "user.update", "user.delete"],
	},
	{
		key: "file",
		permissions: [
			"file.create",
			"file.read",
			"file.read-content",
			"file.update",
			"file.delete",
			"file.archive",
			"file.sftp",
		],
	},
	{
		key: "backup",
		permissions: [
			"backup.create",
			"backup.read",
			"backup.delete",
			"backup.download",
			"backup.restore",
		],
	},
	{
		key: "allocation",
		permissions: [
			"allocation.read",
			"allocation.create",
			"allocation.update",
			"allocation.delete",
		],
	},
	{
		key: "startup",
		permissions: ["startup.read", "startup.update", "startup.docker-image"],
	},
	{
		key: "database",
		permissions: [
			"database.create",
			"database.read",
			"database.update",
			"database.delete",
			"database.view_password",
		],
	},
	{
		key: "schedule",
		permissions: [
			"schedule.create",
			"schedule.read",
			"schedule.update",
			"schedule.delete",
		],
	},
	{ key: "settings", permissions: ["settings.rename", "settings.reinstall"] },
	{ key: "activity", permissions: ["activity.read"] },
] as const satisfies ReadonlyArray<{
	key: string;
	permissions: ReadonlyArray<Permission>;
}>;

export type PermissionGroup = (typeof permissionGroups)[number];

/** Any permission that can be ticked; everything but `websocket.connect`. */
export type GrantablePermission = PermissionGroup["permissions"][number];

/**
 * Whether the signed-in user may tick `permission` for a subuser. Like the
 * backend: you can hand out what you hold yourself, and leave alone what the
 * subuser already has.
 */
export function canGrant(
	server: Pick<MyServer, "permissions">,
	permission: Permission,
	current: ReadonlyArray<Permission>,
): boolean {
	return can(server, permission) || current.includes(permission);
}

/** The ticked permissions without the one the backend always adds. */
export function editable(
	permissions: ReadonlyArray<Permission>,
): Array<Permission> {
	return permissions.filter((permission) => permission !== "websocket.connect");
}

/** Ticks or unticks a whole group, leaving anything you can't grant as it is. */
export function toggleGroup(
	selected: ReadonlyArray<Permission>,
	group: ReadonlyArray<Permission>,
	on: boolean,
	grantable: (permission: Permission) => boolean,
): Array<Permission> {
	const changeable = group.filter(grantable);
	const rest = selected.filter(
		(permission) => !changeable.includes(permission),
	);
	return on ? [...rest, ...changeable] : rest;
}

const groupCapabilities = {
	user: "users",
	file: "files",
	backup: "backups",
	allocation: "network",
	startup: "startup",
	database: "databases",
	schedule: "schedules",
	settings: "settings",
	activity: "activity",
} satisfies Record<Exclude<PermissionGroup["key"], "control">, Capability>;

export function availableGroups({
	capabilities,
}: Pick<MyServer, "capabilities">) {
	return permissionGroups.flatMap(({ key, permissions }) => {
		const visible = permissions.filter((p) => {
			if (p === "control.console") return capabilities.includes("console");
			if (p === "file.sftp") return capabilities.includes("sftp");
			return key === "control" || capabilities.includes(groupCapabilities[key]);
		});
		return visible.length ? [{ key, permissions: visible }] : [];
	});
}
