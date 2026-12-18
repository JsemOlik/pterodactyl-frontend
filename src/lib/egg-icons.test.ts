import { describe, expect, it } from "vitest";
import { eggIcons, eggIconUrl } from "./egg-icons";

describe("egg icons", () => {
	it("has an image and a name for every icon", () => {
		for (const { src, label } of Object.values(eggIcons)) {
			expect(src).toBeTruthy();
			expect(label).toBeTruthy();
		}
	});

	it("resolves an egg's icon, and nothing for none or one this build doesn't know", () => {
		expect(eggIconUrl("minecraft")).toBe(eggIcons.minecraft.src);
		expect(eggIconUrl(null)).toBeNull();
		expect(eggIconUrl(undefined)).toBeNull();
		// A newer backend may know icons this frontend doesn't yet.
		expect(eggIconUrl("doom" as never)).toBeNull();
	});
});
