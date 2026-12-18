/** A size given in MiB, in the largest unit that keeps it at or above 1. */
export function formatMebibytes(mebibytes: number): string {
	if (mebibytes >= 1024 * 1024) return `${round(mebibytes / 1024 / 1024)} TiB`;
	if (mebibytes >= 1024) return `${round(mebibytes / 1024)} GiB`;
	return `${mebibytes} MiB`;
}

function round(value: number): string {
	return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

const byteUnits = ["B", "KiB", "MiB", "GiB", "TiB"];

/** A size in bytes, in the largest binary unit that keeps it at or above 1. */
export function formatBytes(bytes: number): string {
	let value = Math.max(0, bytes);
	let unit = 0;
	while (value >= 1024 && unit < byteUnits.length - 1) {
		value /= 1024;
		unit++;
	}
	return unit === 0
		? `${Math.round(value)} B`
		: `${value >= 100 ? Math.round(value) : value.toFixed(value >= 10 ? 1 : 2)} ${byteUnits[unit]}`;
}

/** How long a server has been up, from milliseconds: "3d 4h", "2h 5m", "45s". */
export function formatUptime(milliseconds: number): string {
	const seconds = Math.floor(milliseconds / 1000);
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	if (days > 0) return `${days}d ${hours}h`;
	if (hours > 0) return `${hours}h ${minutes}m`;
	if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
	return `${seconds}s`;
}

export type UsageLevel = "normal" | "high" | "critical";

/** How close usage is to a limit: high from 80%, critical from 95%. A limit of 0 or less means unlimited. */
export function usageLevel(used: number, limit: number): UsageLevel {
	if (limit <= 0) return "normal";
	const ratio = used / limit;
	if (ratio >= 0.95) return "critical";
	if (ratio >= 0.8) return "high";
	return "normal";
}
