import { LayoutDashboard, SquareTerminal } from "lucide-react";
import { DatabaseOverview } from "./database";
import { ConsolePage } from "./game";

const shared = [
	"users",
	"backups",
	"schedules",
	"network",
	"activity",
	"settings",
];
export const kinds = {
	game: {
		overview: ConsolePage,
		icon: SquareTerminal,
		label: "server.tabs.console",
		tabs: [...shared, "files", "databases", "startup"],
	},
	database: {
		overview: DatabaseOverview,
		icon: LayoutDashboard,
		label: "server.tabs.overview",
		tabs: shared,
	},
} as const;
