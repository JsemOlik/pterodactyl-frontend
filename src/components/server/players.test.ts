import { expect, it } from "vitest";
import { reportsPlayers } from "./players";

it("requests player counts only when supported", () => {
	expect(reportsPlayers({ capabilities: ["console", "players"] })).toBe(true);
	expect(reportsPlayers({ capabilities: ["connection_info"] })).toBe(false);
});
