import { describe, expect, it } from "vitest";
import type { StatsHistory, StatsPoint } from "#/api/generated/types.gen";
import { nearest, segments } from "#/components/server/graph";
import { average, historyPoints, timeLabels } from "./resource-history";

const point = (at: string, cpu: number): StatsPoint => ({
	at,
	cpu,
	cpu_peak: cpu * 2,
	memory: 0,
	memory_peak: 0,
	disk: 0,
	rx: 0,
	tx: 0,
	players: null,
	tps: null,
});

const history: StatsHistory = {
	from: "2026-12-21T12:00:00Z",
	to: "2026-12-21T13:00:00Z",
	step: 60,
	points: [
		// The step the range starts in.
		point("2026-12-21T11:59:30Z", 10),
		point("2026-12-21T12:00:30Z", 20),
		point("2026-12-21T12:30:00Z", 60),
	],
};

describe("historyPoints", () => {
	const points = historyPoints(history, "hour", [
		(p) => p.cpu,
		(p) => p.cpu_peak,
	]);

	it("places points by time and keeps them inside the plot", () => {
		expect(points[0].x).toBe(0);
		expect(points[2].x).toBe(50);
		expect(points[1].values).toEqual([20, 40]);
	});

	it("breaks the line while the server was offline", () => {
		expect(points.map((p) => p.gap)).toEqual([false, false, true]);
		expect(segments(points).map((line) => line.length)).toEqual([2, 1]);
	});

	it("finds the point under the pointer, and none in a gap", () => {
		expect(nearest(points, 49, 3)).toBe(2);
		expect(nearest(points, 25, 3)).toBeNull();
	});
});

it("labels the start, middle and end", () => {
	expect(timeLabels(history, "month", "en-US")).toHaveLength(3);
	// Shorter than a day, the date would only be in the way.
	for (const range of ["quarter_hour", "half_day"] as const) {
		for (const label of timeLabels(history, range, "en-US")) {
			expect(label).toMatch(/^\d\d:\d\d [AP]M$/);
		}
	}
});

it("averages", () => {
	expect(average(history.points, (p) => p.cpu)).toBe(30);
	expect(average<StatsPoint>([], (p) => p.cpu)).toBe(0);
});
