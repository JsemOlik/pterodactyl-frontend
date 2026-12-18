import type {
	Connection,
	DatabaseEngine,
	EggIcon,
	EggInput,
} from "#/api/generated/types.gen";
import { connectionUri } from "./connection-uri";

export const engines = {
	postgresql: {
		name: "PostgreSQL",
		feature: "managed_postgres",
		icon: "postgresql",
		uri: connectionUri("postgresql"),
	},
	mariadb: {
		name: "MariaDB",
		feature: "managed_mariadb",
		icon: "mariadb",
		uri: connectionUri("mysql"),
	},
	redis: {
		name: "Redis",
		feature: "managed_redis",
		icon: "redis",
		uri: connectionUri("redis"),
	},
} satisfies Record<
	DatabaseEngine,
	{
		name: string;
		feature: string;
		icon: EggIcon;
		uri: (connection: Connection, password: string) => string;
	}
>;

/** Preview unsaved egg settings using the same feature contract as the panel. */
export function defaultEggIcon(
	kind: EggInput["kind"],
	features: string[],
): EggIcon | null {
	if (kind !== "database") return null;
	const matches = Object.values(engines).filter((engine) =>
		features.includes(engine.feature),
	);
	return matches.length === 1 ? matches[0].icon : null;
}
