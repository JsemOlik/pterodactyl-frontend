import { expect, it } from "vitest";
import { inMinutes, splitMinutes, wholeNumber } from "./invite-time";

it("turns a custom time into minutes", () => {
	expect(inMinutes("45", "minutes")).toBe(45);
	expect(inMinutes("1.5", "hours")).toBe(90);
	expect(inMinutes("2", "weeks")).toBe(20_160);
});

it("sends what isn't a usable number as 0, for the panel to refuse", () => {
	for (const typed of ["", "0", "-3", "abc"]) {
		expect(wholeNumber(typed)).toBe(0);
		expect(inMinutes(typed, "days")).toBe(0);
	}
	expect(wholeNumber("1e30")).toBe(1_000_000);
});

it("starts editing from the chosen time", () => {
	expect(splitMinutes(7 * 24 * 60)).toEqual({ amount: "7", unit: "days" });
	expect(splitMinutes(60)).toEqual({ amount: "1", unit: "hours" });
	expect(splitMinutes(90)).toEqual({ amount: "90", unit: "minutes" });
});
