import { describe, expect, it } from "vitest";
import { formatMebibytes } from "./units";

describe("formatMebibytes", () => {
	it("picks the largest whole unit", () => {
		expect(formatMebibytes(512)).toBe("512 MiB");
		expect(formatMebibytes(4096)).toBe("4 GiB");
		expect(formatMebibytes(1536)).toBe("1.5 GiB");
		expect(formatMebibytes(2 * 1024 * 1024)).toBe("2 TiB");
	});
});
