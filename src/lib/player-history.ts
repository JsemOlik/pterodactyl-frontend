import type { PlayerRecord, PlayerVisit } from "#/api/generated/types.gen";

export type PlayerSort = "seconds" | "last_seen";

/** Those who played the longest, or last, first. */
export function sortPlayers(
	players: PlayerRecord[],
	by: PlayerSort,
): PlayerRecord[] {
	return [...players].sort((a, b) =>
		by === "seconds"
			? b.seconds - a.seconds
			: Date.parse(b.last_seen) - Date.parse(a.last_seen),
	);
}

/** Where each visit goes on a timeline, in percent. One that started earlier is cut off at its start. */
export function visitBars(
	visits: PlayerVisit[],
	range: { from: string; to: string },
): { left: number; width: number }[] {
	const from = Date.parse(range.from);
	const span = Date.parse(range.to) - from;
	const place = (at: string) =>
		Math.min(100, Math.max(0, ((Date.parse(at) - from) / span) * 100));
	return visits.map((visit) => {
		const left = place(visit.from);
		return { left, width: place(visit.to) - left };
	});
}

/** "3d 4h", "2h 5m" or "12m". Visits are only known to the minute. */
export function formatPlaytime(seconds: number): string {
	const minutes = Math.max(1, Math.round(seconds / 60));
	const hours = Math.floor(minutes / 60);
	if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
	if (hours > 0) return `${hours}h ${minutes % 60}m`;
	return `${minutes}m`;
}
