import { describe, expect, it } from "vitest";
import type {
	AddonDependency,
	AddonEnvironment,
	AddonVersion,
} from "#/api/generated/types.gen";
import {
	ANY_VERSION,
	missingRequirements,
	recommended,
	resolveTarget,
	updateFor,
} from "./addons";

const version = (
	id: string,
	channel: AddonVersion["channel"] = "release",
	options: { file?: boolean; needs?: AddonDependency[] } = {},
): AddonVersion => ({
	id,
	name: id,
	channel,
	published_at: null,
	game_versions: [],
	file: options.file === false ? null : { name: `${id}.jar`, size: 1, url: "" },
	dependencies: options.needs ?? [],
});

const environment: AddonEnvironment = {
	loader: "fabric",
	game_version: "1.21.1",
	loaders: [
		{
			id: "fabric",
			folder: "mods",
			providers: ["modrinth", "curseforge"],
			is_proxy: false,
		},
		{
			id: "velocity",
			folder: "plugins",
			providers: ["modrinth", "hangar"],
			is_proxy: true,
		},
	],
	game_versions: ["1.21.1"],
	curseforge_enabled: false,
};

describe("resolveTarget", () => {
	it("uses what the server's files say until something is picked", () => {
		expect(resolveTarget(environment, {})).toMatchObject({
			loader: "fabric",
			folder: "mods",
			gameVersion: "1.21.1",
			provider: "modrinth",
			needsCurseforgeKey: true,
		});
		expect(
			resolveTarget(environment, { version: ANY_VERSION }).gameVersion,
		).toBeUndefined();
	});

	it("has no game version for a proxy", () => {
		expect(
			resolveTarget(environment, { loader: "velocity" }).gameVersion,
		).toBeUndefined();
	});

	it("ignores a site this loader doesn't have, or that needs a key", () => {
		expect(resolveTarget(environment, { provider: "hangar" }).provider).toBe(
			"modrinth",
		);
		expect(
			resolveTarget(environment, { provider: "curseforge" }).provider,
		).toBe("modrinth");
		expect(
			resolveTarget(
				{ ...environment, curseforge_enabled: true },
				{ provider: "curseforge" },
			).provider,
		).toBe("curseforge");
	});
});

describe("versions", () => {
	const versions = [
		version("beta", "beta"),
		version("elsewhere", "release", { file: false }),
		version("new"),
		version("old"),
	];

	it("suggests the newest release that can be installed", () => {
		expect(recommended(versions)?.id).toBe("new");
		expect(recommended([version("beta", "beta")])?.id).toBe("beta");
		expect(recommended([])).toBeUndefined();
	});

	it("offers an update only to something newer", () => {
		expect(updateFor(versions, "old")?.id).toBe("new");
		expect(updateFor(versions, "ancient")?.id).toBe("new");
		expect(updateFor(versions, "new")).toBeUndefined();
		// Already on a beta that came after the last release.
		expect(updateFor(versions, "beta")).toBeUndefined();
	});
});

it("finds everything that's missing, in the order to install it", async () => {
	const need = (project_id: string | null, name = project_id ?? "") => ({
		project_id,
		name,
	});
	const projects: Record<string, AddonVersion[]> = {
		// These two need each other.
		a: [version("a1", "release", { needs: [need("b"), need("api")] })],
		b: [version("b1", "release", { needs: [need("a")] })],
		api: [version("api1")],
	};

	const missing = await missingRequirements(
		[need("a"), need("have"), need("gone"), need(null, "Vault")],
		(id) => id === "have",
		async (id) => {
			if (!projects[id]) throw new Error("not found");
			return projects[id];
		},
	);

	expect(missing.map((r) => [r.name, r.version?.id])).toEqual([
		["b", "b1"],
		["api", "api1"],
		["a", "a1"],
		["gone", undefined],
		["Vault", undefined],
	]);
});
