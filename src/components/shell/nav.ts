import type { LinkOptions } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import {
	Boxes,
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
	UserRound,
	Users,
} from "lucide-react";
import { useAccount } from "#/api/use-account";

export interface NavItem {
	/** Stable id, used for keys. */
	id: string;
	to: LinkOptions["to"];
	label: (t: TFunction) => string;
	icon: LucideIcon;
	/** Match only the exact path (for index routes). */
	exact?: boolean;
}

export interface NavSection {
	id: "servers" | "account" | "admin";
	label: (t: TFunction) => string;
	items: NavItem[];
	/** Only shown to root administrators. */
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
				to: "/admin/users",
				label: (t) => t("nav.adminUsers"),
				icon: Users,
			},
			{
				id: "admin.servers",
				to: "/admin/servers",
				label: (t) => t("nav.adminServers"),
				icon: Boxes,
			},
			{
				id: "admin.locations",
				to: "/admin/locations",
				label: (t) => t("nav.adminLocations"),
				icon: MapPin,
			},
			{
				id: "admin.nodes",
				to: "/admin/nodes",
				label: (t) => t("nav.adminNodes"),
				icon: Server,
			},
			{
				id: "admin.eggs",
				to: "/admin/eggs",
				label: (t) => t("nav.adminEggs"),
				icon: Egg,
			},
			{
				id: "admin.tags",
				to: "/admin/tags",
				label: (t) => t("nav.adminTags"),
				icon: Tags,
			},
			{
				id: "admin.mounts",
				to: "/admin/mounts",
				label: (t) => t("nav.adminMounts"),
				icon: FolderSymlink,
			},
			{
				id: "admin.databaseHosts",
				to: "/admin/database-hosts",
				label: (t) => t("nav.adminDatabaseHosts"),
				icon: Database,
			},
			{
				id: "admin.applicationKeys",
				to: "/admin/application-keys",
				label: (t) => t("nav.adminApplicationKeys"),
				icon: Plug,
			},
			{
				id: "admin.settings",
				to: "/admin/settings",
				label: (t) => t("nav.adminSettings"),
				icon: Settings,
			},
		],
	},
];

/** The sections the signed-in user may see. */
export function useNavSections(): NavSection[] {
	const account = useAccount();
	return navSections.filter(
		(section) => !section.adminOnly || account.root_admin,
	);
}
