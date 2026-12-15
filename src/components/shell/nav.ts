import type { LinkOptions } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import {
	LayoutGrid,
	type LucideIcon,
	ShieldCheck,
	UserRound,
} from "lucide-react";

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
}

// Shell navigation. Later phases add items here (account security, API keys,
// admin nodes/eggs…) as their routes land.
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
			},
		],
	},
	{
		id: "admin",
		label: (t) => t("nav.admin"),
		items: [
			{
				id: "admin.overview",
				to: "/admin",
				label: (t) => t("nav.adminOverview"),
				icon: ShieldCheck,
			},
		],
	},
];
