import { describe, expect, it } from "vitest";
import {
	addSample,
	HISTORY_LENGTH,
	niceByteCeiling,
	niceCeiling,
} from "./stats-history";
import type { Stats } from "./wings-socket";

const stats = (rx: number, tx: number): Stats => ({
	state: "running",
	memory_bytes: 1024,
	memory_limit_bytes: 0,
	cpu_absolute: 12.5,
	disk_bytes: 0,
	uptime: 0,
	network: { rx_bytes: rx, tx_bytes: tx },
});

describe("addSample", () => {
	it("turns network totals into rates per second", () => {
		const first = addSample([], stats(1000, 500), 0);
		expect(first[0]).toMatchObject({ rx: 0, tx: 0, cpu: 12.5, memory: 1024 });

		const second = addSample(first, stats(5000, 2500), 2000);
		expect(second[1]).toMatchObject({ rx: 2000, tx: 1000 });
	});

	it("shows no rate after the counters reset", () => {
		const history = addSample([], stats(9000, 9000), 0);
		expect(addSample(history, stats(10, 10), 2000)[1]).toMatchObject({
			rx: 0,
			tx: 0,
		});
	});

	it("keeps only the latest samples", () => {
		let history = addSample([], stats(0, 0), 0);
		for (let i = 1; i <= HISTORY_LENGTH + 5; i++) {
			history = addSample(history, stats(i, i), i * 2000);
		}
		expect(history).toHaveLength(HISTORY_LENGTH);
		expect(history.at(-1)?.at).toBe((HISTORY_LENGTH + 5) * 2000);
	});
});

describe("niceCeiling", () => {
	it("rounds up to 1, 2 or 5 times a power of ten", () => {
		expect(niceCeiling(0)).toBe(1);
		expect(niceCeiling(7)).toBe(10);
		expect(niceCeiling(120)).toBe(200);
		expect(niceCeiling(350)).toBe(500);
		expect(niceCeiling(1000)).toBe(1000);
	});
});

describe("niceByteCeiling", () => {
	it("rounds up to a power of two, at least 1 KiB", () => {
		expect(niceByteCeiling(0)).toBe(1024);
		expect(niceByteCeiling(1.7 * 1024 ** 3)).toBe(2 * 1024 ** 3);
		expect(niceByteCeiling(4096)).toBe(4096);
	});
});
