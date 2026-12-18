import { expect, it } from "vitest";
import { availableGroups } from "#/components/server/subusers/permissions";
import { availableTabs } from "./tabs";

it("requires both a capability and a permission", () => {
	expect(
		availableTabs({
			permissions: ["*"],
			capabilities: ["backups", "users"],
		}).map((t) => t.id),
	).toEqual(["users", "backups"]);
	expect(
		availableTabs({
			permissions: ["backup.read"],
			capabilities: ["files", "backups"],
		}).map((t) => t.id),
	).toEqual(["backups"]);
});

it("limits assignable permissions to the workload", () => {
	const permissions = availableGroups({
		capabilities: ["backups", "users"],
	}).flatMap((g) => g.permissions);
	expect(permissions).toContain("control.start");
	expect(permissions).toContain("backup.read");
	expect(permissions).not.toContain("control.console");
	expect(permissions).not.toContain("file.sftp");
	expect(permissions).not.toContain("startup.read");
});
