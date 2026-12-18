import { describe, expect, it } from "vitest";
import { reportsPlayers } from "./players";

describe("reportsPlayers", () => {
	it("is on for Minecraft eggs, which have a EULA, and off for others", () => {
		expect(reportsPlayers({ egg_features: ["eula", "java_version"] })).toBe(
			true,
		);
		expect(reportsPlayers({ egg_features: [] })).toBe(false);
		expect(reportsPlayers({ egg_features: ["steam_disk_space"] })).toBe(false);
	});
});
