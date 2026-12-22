import type { LinkOptions } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import {
	Boxes,
	CircleArrowUp,
	Database,
	Egg,
	FolderSymlink,
	History,
	KeyRound,
	KeySquare,
	LayoutGrid,
	type LucideIcon,
	MapPin,
	Plug,
	Server,
	Settings,
	ShieldCheck,
	ShieldEllipsis,
	Tags,
	UserCog,
	UserRound,
	Users,
} from "lucide-react";
import { type AdminArea, useAdminAccess } from "#/api/use-admin-access";

export interface NavItem {
	/** Stable id, used for keys. */
	id: string;
	to: LinkOptions["to"];
	label: (t: TFunction) => string;
	icon: LucideIcon;
	/** Match only the exact path (for index routes). */
	exact?: boolean;
	/** The admin area the user needs to read to see it. */
	area?: AdminArea;
}

export interface NavSection {
	id: "servers" | "account" | "admin";
	label: (t: TFunction) => string;
	items: NavItem[];
	/** Only shown to admins: root admins, and staff whose roles allow something. */
	adminOnly?: boolean;
}

// Shell navigation. Later phases add items here as their routes land.
export const navSections: NavSection[] = [
	{
		id: "servers",
		label: (t) => t("nav.servers"),
		items: [
			{
				id: "servers.all",
				to: "/",
				label: (t) => t("nav.allServers"),
				icon: LayoutGrid,
				exact: true,
			},
			{
				id: "servers.updates",
				to: "/updates",
				label: (t) => t("nav.updates"),
				icon: CircleArrowUp,
			},
		],
	},
	{
		id: "account",
		label: (t) => t("nav.account"),
		items: [
			{
				id: "account.overview",
				to: "/account",
				label: (t) => t("nav.accountOverview"),
				icon: UserRound,
				exact: true,
			},
			{
				id: "account.security",
				to: "/account/security",
				label: (t) => t("nav.accountSecurity"),
				icon: ShieldEllipsis,
			},
			{
				id: "account.ssh-keys",
				to: "/account/ssh-keys",
				label: (t) => t("nav.accountSshKeys"),
				icon: KeySquare,
			},
			{
				id: "account.api-keys",
				to: "/account/api-keys",
				label: (t) => t("nav.accountApiKeys"),
				icon: KeyRound,
			},
			{
				id: "account.activity",
				to: "/account/activity",
				label: (t) => t("nav.accountActivity"),
				icon: History,
			},
		],
	},
	{
		id: "admin",
		label: (t) => t("nav.admin"),
		adminOnly: true,
		items: [
			{
				id: "admin.overview",
				to: "/admin",
				label: (t) => t("nav.adminOverview"),
				icon: ShieldCheck,
				exact: true,
			},
			{
				id: "admin.users",
				area: "users",
				to: "/admin/users",
				label: (t) => t("nav.adminUsers"),
				icon: Users,
			},
			{
				id: "admin.servers",
				area: "servers",
				to: "/admin/servers",
				label: (t) => t("nav.adminServers"),
				icon: Boxes,
			},
			{
				id: "admin.locations",
				area: "locations",
				to: "/admin/locations",
				label: (t) => t("nav.adminLocations"),
				icon: MapPin,
			},
			{
				id: "admin.nodes",
				area: "nodes",
				to: "/admin/nodes",
				label: (t) => t("nav.adminNodes"),
				icon: Server,
			},
			{
				id: "admin.eggs",
				area: "eggs",
				to: "/admin/eggs",
				label: (t) => t("nav.adminEggs"),
				icon: Egg,
			},
			{
				id: "admin.tags",
				area: "eggs",
				to: "/admin/tags",
				label: (t) => t("nav.adminTags"),
				icon: Tags,
			},
			{
				id: "admin.mounts",
				area: "mounts",
				to: "/admin/mounts",
				label: (t) => t("nav.adminMounts"),
				icon: FolderSymlink,
			},
			{
				id: "admin.databaseHosts",
				area: "database_hosts",
				to: "/admin/database-hosts",
				label: (t) => t("nav.adminDatabaseHosts"),
				icon: Database,
			},
			{
				id: "admin.roles",
				area: "root",
				to: "/admin/roles",
				label: (t) => t("nav.adminRoles"),
				icon: UserCog,
			},
			{
				id: "admin.applicationKeys",
				area: "root",
				to: "/admin/application-keys",
				label: (t) => t("nav.adminApplicationKeys"),
				icon: Plug,
			},
			{
				id: "admin.settings",
				area: "settings",
				to: "/admin/settings",
				label: (t) => t("nav.adminSettings"),
				icon: Settings,
			},
		],
	},
];

/** The sections and items the signed-in user may see. */
export function useNavSections(): NavSection[] {
	const admin = useAdminAccess();
	return navSections
		.filter((section) => !section.adminOnly || admin.any)
		.map((section) => ({
			...section,
			items: section.items.filter((item) => !item.area || admin.can(item.area)),
		}));
}
