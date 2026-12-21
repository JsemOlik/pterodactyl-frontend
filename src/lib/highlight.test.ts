import { expect, it } from "vitest";
import { splitMatches } from "./highlight";

it("splits around matches, whatever their case", () => {
	expect(splitMatches("Max-Players: max", "max")).toEqual([
		"",
		"Max",
		"-Players: ",
		"max",
		"",
	]);
});

it("takes the search literally", () => {
	expect(splitMatches("a.b axb", "a.b")).toEqual(["", "a.b", " axb"]);
	expect(splitMatches("(x", "(")).toEqual(["", "(", "x"]);
	expect(splitMatches("abc", " ")).toEqual(["abc"]);
});
