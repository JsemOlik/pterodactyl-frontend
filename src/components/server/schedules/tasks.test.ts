import { describe, expect, it } from "vitest";
import type { Capability } from "#/api/generated/types.gen";
import {
	allowedActions,
	allowedSignals,
	canManageTask,
	formatOffset,
	taskPermission,
} from "./tasks";

const server = (permissions: string[], backups = 2) => ({
	permissions,
	capabilities: ["console", "backups"] as Capability[],
	feature_limits: { backups, databases: 0, allocations: 1 },
});

describe("schedule tasks", () => {
	it("needs the permission for what the task does", () => {
		expect(taskPermission("command", "say hi")).toBe("control.console");
		expect(taskPermission("backup", "")).toBe("backup.create");
		expect(taskPermission("power", "start")).toBe("control.start");
		expect(taskPermission("power", "restart")).toBe("control.restart");
		expect(taskPermission("power", "stop")).toBe("control.stop");
		expect(taskPermission("power", "kill")).toBe("control.stop");
	});

	it("offers only what the user can schedule", () => {
		const helper = server(["schedule.update", "control.start"]);
		expect(allowedActions(helper)).toEqual(["power"]);
		expect(allowedSignals(helper)).toEqual(["start"]);
		expect(canManageTask(helper, { action: "power", payload: "start" })).toBe(
			true,
		);
		expect(canManageTask(helper, { action: "power", payload: "kill" })).toBe(
			false,
		);
		expect(allowedActions(server(["*"]))).toEqual([
			"command",
			"power",
			"backup",
		]);
		// No backups allowed on the server, so no backup tasks.
		expect(allowedActions(server(["*"], 0))).toEqual(["command", "power"]);
	});

	it("excludes console commands on managers without a console", () => {
		const db = server(["*"]);
		db.capabilities = ["backups"];
		expect(allowedActions(db)).toEqual(["power", "backup"]);
		expect(canManageTask(db, { action: "command", payload: "hello" })).toBe(
			false,
		);
	});
	it("writes offsets briefly", () => {
		expect(formatOffset(0)).toBe("0s");
		expect(formatOffset(45)).toBe("45s");
		expect(formatOffset(120)).toBe("2m");
		expect(formatOffset(150)).toBe("2m 30s");
	});
});
