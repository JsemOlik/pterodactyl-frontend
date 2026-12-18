import { describe, expect, it } from "vitest";
import { gameIcons, gameIconUrl } from "./game-icons";

describe("game icons", () => {
	it("has an image and a name for every icon", () => {
		for (const { src, label } of Object.values(gameIcons)) {
			expect(src).toBeTruthy();
			expect(label).toBeTruthy();
		}
	});

	it("resolves an egg's icon, and nothing for none or one this build doesn't know", () => {
		expect(gameIconUrl("minecraft")).toBe(gameIcons.minecraft.src);
		expect(gameIconUrl(null)).toBeNull();
		expect(gameIconUrl(undefined)).toBeNull();
		// A newer backend may know icons this frontend doesn't yet.
		expect(gameIconUrl("doom" as never)).toBeNull();
	});
});
