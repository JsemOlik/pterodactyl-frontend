import { describe, expect, it } from "vitest";
import {
	formatBytes,
	formatMebibytes,
	formatUptime,
	usageLevel,
} from "./units";

describe("formatMebibytes", () => {
	it("picks the largest whole unit", () => {
		expect(formatMebibytes(512)).toBe("512 MiB");
		expect(formatMebibytes(4096)).toBe("4 GiB");
		expect(formatMebibytes(1536)).toBe("1.5 GiB");
		expect(formatMebibytes(2 * 1024 * 1024)).toBe("2 TiB");
	});
});

describe("formatBytes", () => {
	it("keeps about three significant digits", () => {
		expect(formatBytes(0)).toBe("0 B");
		expect(formatBytes(512)).toBe("512 B");
		expect(formatBytes(1536)).toBe("1.50 KiB");
		expect(formatBytes(25.5 * 1024 * 1024)).toBe("25.5 MiB");
		expect(formatBytes(300 * 1024 * 1024)).toBe("300 MiB");
		expect(formatBytes(2 * 1024 ** 3)).toBe("2.00 GiB");
	});
});

describe("formatUptime", () => {
	it("shows the two largest units", () => {
		expect(formatUptime(45_000)).toBe("45s");
		expect(formatUptime(125_000)).toBe("2m 5s");
		expect(formatUptime((2 * 3600 + 5 * 60) * 1000)).toBe("2h 5m");
		expect(formatUptime((3 * 86400 + 4 * 3600) * 1000)).toBe("3d 4h");
	});
});

describe("usageLevel", () => {
	it("turns high at 80% and critical at 95%", () => {
		expect(usageLevel(79, 100)).toBe("normal");
		expect(usageLevel(80, 100)).toBe("high");
		expect(usageLevel(94.9, 100)).toBe("high");
		expect(usageLevel(95, 100)).toBe("critical");
		expect(usageLevel(130, 100)).toBe("critical");
	});

	it("never warns without a limit", () => {
		expect(usageLevel(1e12, 0)).toBe("normal");
	});
});
