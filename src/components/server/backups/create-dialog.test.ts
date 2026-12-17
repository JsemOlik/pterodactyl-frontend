import { describe, expect, it } from "vitest";
import { ignoredPatterns } from "./create-dialog";

describe("ignoredPatterns", () => {
	it("takes one trimmed pattern per line and skips blank lines", () => {
		expect(ignoredPatterns(" logs/ \n\n*.log\r\n  \n")).toEqual([
			"logs/",
			"*.log",
		]);
	});
});
