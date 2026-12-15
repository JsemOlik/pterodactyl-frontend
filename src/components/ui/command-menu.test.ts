import { describe, expect, it } from "vitest";
import { wordFilter } from "./command-menu";

describe("wordFilter", () => {
	it("matches word prefixes in any order", () => {
		expect(wordFilter("Switch to dark theme", "dar")).toBe(1);
		expect(wordFilter("Switch to dark theme", "theme sw")).toBe(1);
		expect(wordFilter("Admin / Overview", "adm over")).toBe(1);
	});

	it("rejects scattered-letter matches", () => {
		expect(wordFilter("Admin / Overview", "dar")).toBe(0);
	});

	it("searches keywords too", () => {
		expect(wordFilter("All servers", "home", ["home", "dashboard"])).toBe(1);
	});
});
