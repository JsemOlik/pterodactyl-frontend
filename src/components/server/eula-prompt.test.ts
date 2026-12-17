import { describe, expect, it } from "vitest";
import { needsEula } from "./eula-prompt";

describe("needsEula", () => {
	it("spots the refusal in the server's output", () => {
		expect(
			needsEula({
				kind: "output",
				text: "[08:12:01 INFO]: You need to agree to the EULA in order to run the server. Go to eula.txt for more info.",
			}),
		).toBe(true);
	});

	it("ignores other lines, and lines that aren't the server's", () => {
		expect(needsEula({ kind: "output", text: "Done (3.2s)!" })).toBe(false);
		expect(
			needsEula({
				kind: "daemon",
				text: "you need to agree to the eula",
			}),
		).toBe(false);
	});
});
