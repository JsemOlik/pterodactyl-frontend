import { describe, expect, it } from "vitest";
import { idParam, pageParam, textParam } from "./search";

describe("search params", () => {
	it("keeps page 1 out of the URL", () => {
		expect(pageParam("1")).toBeUndefined();
		expect(pageParam(3)).toBe(3);
		expect(pageParam("2.5")).toBeUndefined();
		expect(pageParam("abc")).toBeUndefined();
	});

	it("drops blank text", () => {
		expect(textParam("  ")).toBeUndefined();
		expect(textParam(" fra ")).toBe("fra");
		expect(textParam(5)).toBeUndefined();
	});

	it("accepts only positive IDs", () => {
		expect(idParam("4")).toBe(4);
		expect(idParam("0")).toBeUndefined();
		expect(idParam("-2")).toBeUndefined();
	});
});
