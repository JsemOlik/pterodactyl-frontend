import { LayoutDashboard, type LucideIcon, SquareTerminal } from "lucide-react";
import type { ComponentType } from "react";
import type { EggKind } from "#/api/generated/types.gen";
import { DatabaseOverview } from "./database";
import { ConsolePage } from "./game";

export const kinds = {
	game: {
		overview: ConsolePage,
		icon: SquareTerminal,
		label: "server.tabs.console",
	},
	database: {
		overview: DatabaseOverview,
		icon: LayoutDashboard,
		label: "server.tabs.overview",
	},
} as const satisfies Record<
	EggKind,
	{ overview: ComponentType; icon: LucideIcon; label: string }
>;

export const kindOptions = Object.keys(kinds) as EggKind[];
