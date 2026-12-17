import { describe, expect, it } from "vitest";
import {
	crumbs,
	isArchive,
	isEditable,
	isMode,
	join,
	normalizeDir,
	split,
} from "./paths";

describe("normalizeDir", () => {
	it("keeps one leading slash and drops empty parts", () => {
		expect(normalizeDir(undefined)).toBe("/");
		expect(normalizeDir("")).toBe("/");
		expect(normalizeDir("plugins/")).toBe("/plugins");
		expect(normalizeDir("//plugins/./Essentials/")).toBe("/plugins/Essentials");
	});
});

describe("join and split", () => {
	it("joins without doubling the root slash", () => {
		expect(join("/", "eula.txt")).toBe("/eula.txt");
		expect(join("/plugins", "a.jar")).toBe("/plugins/a.jar");
	});

	it("splits a path into its directory and name", () => {
		expect(split("/eula.txt")).toEqual({ dir: "/", name: "eula.txt" });
		expect(split("/plugins/Essentials/config.yml")).toEqual({
			dir: "/plugins/Essentials",
			name: "config.yml",
		});
	});
});

describe("crumbs", () => {
	it("lists each step from the root", () => {
		expect(crumbs("/")).toEqual([]);
		expect(crumbs("/plugins/Essentials")).toEqual([
			{ name: "plugins", path: "/plugins" },
			{ name: "Essentials", path: "/plugins/Essentials" },
		]);
	});
});

describe("isArchive", () => {
	it("knows common archive names", () => {
		expect(isArchive("world.zip")).toBe(true);
		expect(isArchive("archive-2026-12-16.tar.gz")).toBe(true);
		expect(isArchive("server.jar")).toBe(false);
	});
});

describe("isEditable", () => {
	const file = { file: true, size: 100, name: "server.properties" };

	it("opens text, and turns away binaries and big files", () => {
		expect(isEditable({ ...file, mime: "text/plain; charset=utf-8" })).toBe(
			true,
		);
		expect(isEditable({ ...file, mime: "application/json" })).toBe(true);
		expect(isEditable({ ...file, mime: "inode/x-empty" })).toBe(true);
		expect(isEditable({ ...file, mime: "application/java-archive" })).toBe(
			false,
		);
		expect(
			isEditable({ ...file, mime: "text/plain", size: 5 * 1024 * 1024 }),
		).toBe(false);
		expect(isEditable({ ...file, mime: "inode/directory", file: false })).toBe(
			false,
		);
	});
});

describe("isMode", () => {
	it("accepts three or four octal digits", () => {
		expect(isMode("644")).toBe(true);
		expect(isMode("0755")).toBe(true);
		expect(isMode("rwx")).toBe(false);
		expect(isMode("888")).toBe(false);
	});
});
