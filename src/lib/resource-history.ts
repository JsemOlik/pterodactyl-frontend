import type { StatsHistory } from "#/api/generated/types.gen";
import type { GraphPoint } from "#/components/server/graph";

export type StatsRange =
	| "quarter_hour"
	| "hour"
	| "half_day"
	| "day"
	| "week"
	| "month";

const time = { hour: "2-digit", minute: "2-digit" } as const;
const day = { month: "short", day: "numeric" } as const;
/** Short enough that the time alone says when. */
const withinDay = (range: StatsRange) =>
	range === "quarter_hour" || range === "hour" || range === "half_day";

/** Graph points placed by when they were recorded, with a gap wherever nothing was, like while a server was offline. */
export function historyPoints<Point extends { at: string }>(
	history: Omit<StatsHistory, "points"> & { points: Point[] },
	range: StatsRange,
	picks: ((point: Point) => number)[],
	locale?: string,
): GraphPoint[] {
	const from = Date.parse(history.from);
	const span = Date.parse(history.to) - from;
	const format = new Intl.DateTimeFormat(
		locale,
		withinDay(range) ? time : { ...day, ...time },
	);
	let previous: number | undefined;

	return history.points.map((point) => {
		const at = Date.parse(point.at);
		const gap =
			previous !== undefined && at - previous > history.step * 1000 * 1.5;
		previous = at;
		return {
			// The first step can start a little before the range does.
			x: Math.min(100, Math.max(0, ((at - from) / span) * 100)),
			values: picks.map((pick) => pick(point)),
			gap,
			label: format.format(at),
		};
	});
}

/** The start, middle and end of the range, for below a graph. */
export function timeLabels(
	history: Pick<StatsHistory, "from" | "to">,
	range: StatsRange,
	locale?: string,
): string[] {
	const from = Date.parse(history.from);
	const to = Date.parse(history.to);
	const format = new Intl.DateTimeFormat(
		locale,
		withinDay(range)
			? time
			: range === "day"
				? { weekday: "short", ...time }
				: day,
	);
	return [from, (from + to) / 2, to].map((at) => format.format(at));
}

export function average<Point>(
	points: Point[],
	pick: (point: Point) => number,
): number {
	if (points.length === 0) return 0;
	return points.reduce((sum, point) => sum + pick(point), 0) / points.length;
}
