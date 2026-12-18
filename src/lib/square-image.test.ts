import { describe, expect, it } from "vitest";
import { centreSquare } from "./square-image";

describe("centreSquare", () => {
	it("takes the middle of a wide image", () => {
		expect(centreSquare(400, 200)).toEqual([100, 0, 200]);
	});

	it("takes the middle of a tall image", () => {
		expect(centreSquare(100, 300)).toEqual([0, 100, 100]);
	});

	it("keeps a square image whole", () => {
		expect(centreSquare(64, 64)).toEqual([0, 0, 64]);
	});
});
