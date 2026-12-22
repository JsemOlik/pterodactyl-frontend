import type { NodeServer } from "#/api/generated/types.gen";

export const USAGE_COLUMNS = ["cpu", "memory", "disk"] as const;
export type UsageColumn = (typeof USAGE_COLUMNS)[number];

/** The servers that use the most of `column` first, then by name. */
export function byUsage(
	servers: NodeServer[],
	column: UsageColumn,
): NodeServer[] {
	return [...servers].sort(
		(a, b) => b[column] - a[column] || a.name.localeCompare(b.name),
	);
}

/** How long a server's bar is, out of 100, next to all of the node's servers. */
export function shareOf(
	servers: NodeServer[],
	server: NodeServer,
	column: UsageColumn,
): number {
	const total = servers.reduce((sum, other) => sum + other[column], 0);
	return total > 0 ? (server[column] / total) * 100 : 0;
}
