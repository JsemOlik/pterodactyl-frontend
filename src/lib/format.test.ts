import { describe, expect, it } from "vitest";
import { formatRelative } from "./format";

describe("formatRelative", () => {
	const now = new Date("2026-12-15T12:00:00Z");

	it("rounds to the largest whole unit", () => {
		expect(formatRelative("2026-12-15T11:57:00Z", now, "en")).toBe(
			"3 minutes ago",
		);
		expect(formatRelative("2026-12-13T12:00:00Z", now, "en")).toBe(
			"2 days ago",
		);
		expect(formatRelative("2026-12-25T12:00:00Z", now, "en")).toBe("next week");
	});

	it("says now for the last few seconds", () => {
		expect(formatRelative("2026-12-15T11:59:40Z", now, "en")).toBe("now");
	});
});
