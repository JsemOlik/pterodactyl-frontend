import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
	it("joins conditional class names", () => {
		const active = false;
		expect(cn("px-2", active && "font-bold", undefined, ["text-sm"])).toBe(
			"px-2 text-sm",
		);
	});

	it("lets later Tailwind utilities override earlier ones", () => {
		expect(cn("px-2 py-1 bg-red-500", "px-4", { "bg-blue-500": true })).toBe(
			"py-1 px-4 bg-blue-500",
		);
	});
});
