import type { NodeServer } from "#/api/generated/types.gen";

const MIB = 1024 * 1024;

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

/**
 * How full a server's bar is, out of 100: what it uses of its limit, or of the whole node when it has none. `null`
 * when there's nothing to compare with, like before it's known how many threads the machine has.
 */
export function usedPercent(
	server: NodeServer,
	column: UsageColumn,
	node: { memory: number; disk: number; cpus: number | undefined },
): number | null {
	const capacity =
		column === "cpu"
			? server.cpu_limit || (node.cpus ?? 0) * 100
			: (server[`${column}_limit`] || node[column]) * MIB;
	return capacity > 0 ? Math.min(100, (server[column] / capacity) * 100) : null;
}
