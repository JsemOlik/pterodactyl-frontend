import { describe, expect, it } from "vitest";
import type { NodeServer } from "#/api/generated/types.gen";
import { byUsage, usedPercent } from "./usage";

const server = (name: string, cpu: number, memory: number): NodeServer => ({
	id: 1,
	uuid: name,
	name,
	state: "running",
	cpu,
	memory,
	disk: 0,
	cpu_limit: 0,
	memory_limit: 0,
	disk_limit: 0,
});
const servers = [
	server("B", 10, 300),
	server("A", 10, 0),
	server("C", 60, 100),
];

describe("byUsage", () => {
	it("puts the biggest user of the column first, then goes by name", () => {
		const names = (column: "cpu" | "memory") =>
			byUsage(servers, column).map((s) => s.name);
		expect(names("cpu")).toEqual(["C", "A", "B"]);
		expect(names("memory")).toEqual(["B", "C", "A"]);
	});
});

describe("usedPercent", () => {
	const MIB = 1024 * 1024;
	const node = { memory: 8192, disk: 20_480, cpus: 4 };

	it("compares with the server's limit, not with the other servers", () => {
		const limited = {
			...server("A", 3, 1536 * MIB),
			cpu_limit: 300,
			memory_limit: 6144,
		};
		expect(usedPercent(limited, "cpu", node)).toBe(1);
		expect(usedPercent(limited, "memory", node)).toBe(25);
	});

	it("compares with the whole node when the server has no limit", () => {
		const unlimited = server("A", 100, 2048 * MIB);
		expect(usedPercent(unlimited, "cpu", node)).toBe(25);
		expect(usedPercent(unlimited, "memory", node)).toBe(25);
		expect(
			usedPercent(unlimited, "cpu", { ...node, cpus: undefined }),
		).toBeNull();
	});

	it("stops at full", () => {
		const over = { ...server("A", 120, 0), cpu_limit: 100 };
		expect(usedPercent(over, "cpu", node)).toBe(100);
	});
});
