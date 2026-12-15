import { describe, expect, it } from "vitest";
import { move, parseObject } from "./egg-form";

describe("parseObject", () => {
	it("treats a blank field as an empty object", () => {
		expect(parseObject("  ")).toEqual({ value: {} });
	});

	it("accepts only JSON objects", () => {
		expect(parseObject('{"done": "ready"}')).toEqual({
			value: { done: "ready" },
		});
		expect(parseObject("[]")).toEqual({ error: "jsonObject" });
		expect(parseObject('"done"')).toEqual({ error: "jsonObject" });
		expect(parseObject("{ nope")).toEqual({ error: "invalidJson" });
	});
});

describe("move", () => {
	it("moves an item without changing the original", () => {
		const items = ["a", "b", "c"];
		expect(move(items, 2, 0)).toEqual(["c", "a", "b"]);
		expect(items).toEqual(["a", "b", "c"]);
	});
});
