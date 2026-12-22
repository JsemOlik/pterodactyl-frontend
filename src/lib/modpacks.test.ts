import { describe, expect, it } from "vitest";
import { memoryShortfall } from "./modpacks";

describe("memoryShortfall", () => {
	it("goes by what the site recommends", () => {
		expect(memoryShortfall(4096, 6144)).toBe(6144);
		expect(memoryShortfall(6144, 6144)).toBeUndefined();
		expect(memoryShortfall(2048, 1024)).toBeUndefined();
	});

	it("assumes 4 GiB when the site doesn't say", () => {
		expect(memoryShortfall(2048, null)).toBe(4096);
		expect(memoryShortfall(4096, undefined)).toBeUndefined();
	});

	it("never warns without a limit", () => {
		expect(memoryShortfall(0, 8192)).toBeUndefined();
	});
});
