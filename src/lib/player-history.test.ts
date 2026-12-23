import { expect, it } from "vitest";
import type { PlayerRecord } from "#/api/generated/types.gen";
import { formatPlaytime, sortPlayers, visitBars } from "./player-history";

const player = (
	name: string,
	seconds: number,
	last_seen: string,
): PlayerRecord => ({
	name,
	seconds,
	last_seen,
	first_seen: last_seen,
	online: false,
	visits_count: 1,
	visits: [],
});

it("sorts by time played or by who was there last", () => {
	const players = [
		player("A", 60, "2026-12-23T12:00:00Z"),
		player("B", 600, "2026-12-22T12:00:00Z"),
	];
	const names = (by: "seconds" | "last_seen") =>
		sortPlayers(players, by).map((p) => p.name);
	expect(names("seconds")).toEqual(["B", "A"]);
	expect(names("last_seen")).toEqual(["A", "B"]);
});

it("places visits on the timeline and keeps them inside it", () => {
	const range = { from: "2026-12-23T00:00:00Z", to: "2026-12-23T10:00:00Z" };
	expect(
		visitBars(
			[
				{ from: "2026-12-23T09:00:00Z", to: "2026-12-23T10:01:00Z" },
				{ from: "2026-12-23T02:00:00Z", to: "2026-12-23T04:00:00Z" },
				{ from: "2026-12-22T23:00:00Z", to: "2026-12-23T01:00:00Z" },
			],
			range,
		),
	).toEqual([
		{ left: 90, width: 10 },
		{ left: 20, width: 20 },
		{ left: 0, width: 10 },
	]);
});

it("writes time played without seconds", () => {
	expect(formatPlaytime(60)).toBe("1m");
	expect(formatPlaytime(2 * 3600 + 5 * 60)).toBe("2h 5m");
	expect(formatPlaytime(76 * 3600)).toBe("3d 4h");
});
