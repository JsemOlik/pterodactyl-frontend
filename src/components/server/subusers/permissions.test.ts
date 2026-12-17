import { describe, expect, it } from "vitest";
import type { Permission } from "#/api/generated/types.gen";
import {
	canGrant,
	editable,
	permissionGroups,
	toggleGroup,
} from "./permissions";

describe("permissionGroups", () => {
	it("lists every permission once, except websocket.connect", () => {
		const all = permissionGroups.flatMap((group) => group.permissions);
		expect(new Set(all).size).toBe(all.length);
		expect(all).not.toContain("websocket.connect");
		expect(all).toHaveLength(39);
	});
});

describe("canGrant", () => {
	it("lets owners and admins grant anything", () => {
		expect(canGrant({ permissions: ["*"] }, "file.sftp", [])).toBe(true);
	});

	it("limits subusers to what they hold, or what the target already has", () => {
		const me = { permissions: ["file.read"] };
		expect(canGrant(me, "file.read", [])).toBe(true);
		expect(canGrant(me, "file.sftp", [])).toBe(false);
		expect(canGrant(me, "file.sftp", ["file.sftp"])).toBe(true);
	});
});

describe("editable", () => {
	it("drops websocket.connect", () => {
		expect(editable(["websocket.connect", "file.read"])).toEqual(["file.read"]);
	});
});

describe("toggleGroup", () => {
	const group: Permission[] = ["file.read", "file.update", "file.sftp"];
	const grantable = (permission: Permission) => permission !== "file.sftp";

	it("ticks only what can be granted", () => {
		expect(toggleGroup(["control.start"], group, true, grantable)).toEqual([
			"control.start",
			"file.read",
			"file.update",
		]);
	});

	it("leaves permissions it can't change when unticking", () => {
		expect(
			toggleGroup(["file.read", "file.sftp"], group, false, grantable),
		).toEqual(["file.sftp"]);
	});
});
