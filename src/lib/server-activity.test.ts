import { describe, expect, it } from "vitest";
import {
	activityValues,
	propertyText,
	serverEventKey,
} from "./server-activity";

describe("serverEventKey", () => {
	it("camel-cases known server events", () => {
		expect(serverEventKey("server:power.start")).toBe("powerStart");
		expect(serverEventKey("server:file.create-directory")).toBe(
			"fileCreateDirectory",
		);
	});

	it("finds events whose sentence has plural forms", () => {
		expect(serverEventKey("server:file.delete")).toBe("fileDelete");
	});

	it("knows the events Wings reports", () => {
		expect(serverEventKey("server:sftp.write")).toBe("sftpWrite");
		expect(serverEventKey("server:file.uploaded")).toBe("fileUploaded");
	});

	it("has a sentence for every event the panel and Wings log", () => {
		const events = [
			"allocation.create",
			"backup.complete",
			"backup.delete",
			"backup.download",
			"backup.fail",
			"backup.lock",
			"backup.restore",
			"backup.restore-complete",
			"backup.restore-failed",
			"backup.start",
			"backup.unlock",
			"allocation.delete",
			"allocation.notes",
			"allocation.primary",
			"connection.reveal-password",
			"connection.rotate-password",
			"console.command",
			"database.create",
			"database.delete",
			"database.rotate-password",
			"file.chmod",
			"file.compress",
			"file.copy",
			"file.create-directory",
			"file.decompress",
			"file.delete",
			"file.download",
			"file.pull",
			"file.read",
			"file.rename",
			"file.uploaded",
			"file.write",
			"power.kill",
			"power.restart",
			"power.start",
			"power.stop",
			"schedule.create",
			"schedule.delete",
			"schedule.execute",
			"schedule.update",
			"settings.icon",
			"settings.reinstall",
			"settings.rename",
			"sftp.create",
			"sftp.create-directory",
			"sftp.delete",
			"sftp.denied",
			"sftp.rename",
			"sftp.write",
			"startup.edit",
			"startup.image",
			"subuser.create",
			"subuser.delete",
			"subuser.update",
			"task.create",
			"task.delete",
			"task.update",
		];
		expect(
			events.filter((e) => serverEventKey(`server:${e}`) === null),
		).toEqual([]);
	});

	it("returns null for anything else", () => {
		expect(serverEventKey("server:transfer.start")).toBeNull();
		expect(serverEventKey("user:account.email-changed")).toBeNull();
	});
});

describe("activityValues", () => {
	it("keeps plain values", () => {
		expect(activityValues({ command: "say hi", port: 25565 })).toEqual({
			command: "say hi",
			port: 25565,
		});
	});

	it("summarises a list of names", () => {
		expect(
			activityValues({ directory: "/", files: ["a.txt", "b.txt"] }),
		).toEqual({ directory: "/", files: "a.txt", count: 2 });
	});

	it("describes renames and permission changes", () => {
		expect(
			activityValues({ files: [{ from: "a.txt", to: "old/a.txt" }] }).files,
		).toBe("a.txt → old/a.txt");
		expect(
			activityValues({ files: [{ file: "run.sh", mode: "755" }] }).files,
		).toBe("run.sh (755)");
	});

	it("treats a single name as one file", () => {
		expect(activityValues({ files: "backup.tar.gz" })).toEqual({
			files: "backup.tar.gz",
			count: 1,
		});
	});
});

describe("propertyText", () => {
	it("joins lists and stringifies the rest", () => {
		expect(propertyText(["a", { from: "b", to: "c" }])).toBe("a, b → c");
		expect(propertyText(true)).toBe("true");
	});
});
