import {
	Archive,
	CalendarClock,
	Database,
	FolderOpen,
	Gamepad2,
	Gauge,
	Globe,
	History,
	type LucideIcon,
	Network,
	Puzzle,
	Settings,
	SlidersHorizontal,
	Users,
} from "lucide-react";
import type {
	Capability,
	MyServer,
	Permission,
} from "#/api/generated/types.gen";
import { can } from "#/components/server/status";

/** Each route segment is also a capability in the server response. */
export const tabs = [
	{ id: "files", icon: FolderOpen, permissions: ["file.read"] },
	{ id: "addons", icon: Puzzle, permissions: ["file.read"] },
	{ id: "worlds", icon: Globe, permissions: ["file.read"] },
	{ id: "players", icon: Gamepad2, permissions: ["control.console"] },
	{ id: "performance", icon: Gauge, permissions: ["control.console"] },
	{ id: "users", icon: Users, permissions: ["user.read"] },
	{ id: "backups", icon: Archive, permissions: ["backup.read"] },
	{ id: "databases", icon: Database, permissions: ["database.read"] },
	{ id: "schedules", icon: CalendarClock, permissions: ["schedule.read"] },
	{ id: "startup", icon: SlidersHorizontal, permissions: ["startup.read"] },
	{ id: "network", icon: Network, permissions: ["allocation.read"] },
	{ id: "activity", icon: History, permissions: ["activity.read"] },
	{
		id: "settings",
		icon: Settings,
		permissions: ["settings.rename", "settings.reinstall"],
	},
] as const satisfies readonly {
	id: Capability;
	icon: LucideIcon;
	permissions: Permission[];
}[];

export function availableTabs(
	server: Pick<MyServer, "permissions" | "capabilities">,
) {
	return tabs.filter(
		(tab) =>
			server.capabilities.includes(tab.id) &&
			tab.permissions.some((permission) => can(server, permission)),
	);
}
