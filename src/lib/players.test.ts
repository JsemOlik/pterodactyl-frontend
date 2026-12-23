import { expect, it } from "vitest";
import type { PlayerLists } from "#/api/generated/types.gen";
import { byName, headUrl, isPlayerName, standing } from "./players";

it("knows a player's name from a selector or a sentence", () => {
	for (const name of ["Notch", ".Bedrock_1"]) {
		expect(isPlayerName(name)).toBe(true);
	}
	for (const name of ["", ".", "@a", "two words", "a\nstop"]) {
		expect(isPlayerName(name)).toBe(false);
	}
});

it("finds a player in the lists whatever the case", () => {
	const lists: PlayerLists = {
		online: null,
		whitelist_enabled: true,
		whitelist: [{ uuid: null, name: "Steve" }],
		operators: [],
		banned: [],
		known: [],
	};
	expect(standing(lists, "steve")).toEqual({
		operator: false,
		whitelisted: true,
		banned: false,
	});
});

it("sorts names", () => {
	expect(
		byName([{ name: "p10" }, { name: "P2" }, { name: "a" }]).map((p) => p.name),
	).toEqual(["a", "P2", "p10"]);
});

it("has heads for Java Edition names only", () => {
	expect(headUrl("Notch", 28)).toBe("https://mc-heads.net/avatar/Notch/56");
	expect(headUrl(".BedrockPlayer", 28)).toBeNull();
});
