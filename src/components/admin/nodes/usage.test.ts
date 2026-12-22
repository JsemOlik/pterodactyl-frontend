import { describe, expect, it } from "vitest";
import type { NodeServer } from "#/api/generated/types.gen";
import { byUsage, shareOf } from "./usage";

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

describe("shareOf", () => {
	it("is the server's part of everything the servers use", () => {
		expect(shareOf(servers, servers[2], "cpu")).toBe(75);
		expect(shareOf(servers, servers[0], "disk")).toBe(0);
	});
});
