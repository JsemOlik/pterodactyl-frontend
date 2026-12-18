import { describe, expect, it } from "vitest";
import type { CatalogEgg } from "#/api/generated/types.gen";
import { catalogCategories, filterCatalog } from "./catalog";

const egg = (
	id: string,
	name: string,
	category: string,
	description = "",
): CatalogEgg => ({
	id,
	name,
	category,
	description,
	source_url: `https://eggs.pterodactyl.io/egg/${id}`,
});

const eggs = [
	egg("games-paper", "Paper", "games", "High performance Minecraft server"),
	egg("games-rust-autowipe", "Rust Autowipe", "games"),
	egg("applications-redis-7", "Redis-7", "applications", "In-memory store"),
	egg("generic-rust-generic", "Rust Generic", "generic"),
];

describe("filterCatalog", () => {
	it("keeps everything without filters", () => {
		expect(filterCatalog(eggs, undefined, undefined)).toHaveLength(4);
	});

	it("matches every word against the name, description and id", () => {
		expect(
			filterCatalog(eggs, "minecraft", undefined).map((e) => e.id),
		).toEqual(["games-paper"]);
		expect(
			filterCatalog(eggs, "rust  WIPE", undefined).map((e) => e.id),
		).toEqual(["games-rust-autowipe"]);
		expect(
			filterCatalog(eggs, "applications", undefined).map((e) => e.id),
		).toEqual(["applications-redis-7"]);
	});

	it("puts name matches first, then sorts by name", () => {
		const more = [
			...eggs,
			egg("games-folia", "Folia", "games", "A Paper fork"),
			egg("games-paper-velocity", "paper Velocity", "games"),
		];
		expect(filterCatalog(more, "paper", undefined).map((e) => e.name)).toEqual([
			"Paper",
			"paper Velocity",
			"Folia",
		]);
		expect(
			filterCatalog(eggs, undefined, undefined).map((e) => e.name),
		).toEqual(["Paper", "Redis-7", "Rust Autowipe", "Rust Generic"]);
	});

	it("narrows to a category", () => {
		expect(filterCatalog(eggs, "rust", "generic").map((e) => e.id)).toEqual([
			"generic-rust-generic",
		]);
	});
});

describe("catalogCategories", () => {
	it("lists categories by how many eggs use them", () => {
		expect(catalogCategories([...eggs, egg("x", "X", "")])).toEqual([
			"games",
			"applications",
			"generic",
		]);
	});
});

it("puts bundled eggs first and keeps them searchable and filterable", () => {
	const managed = {
		...egg("managed:postgres-17", "Managed PostgreSQL 17", "managed"),
		source_url: null,
	};
	const catalog = [
		...eggs,
		egg("postgres", "Community PostgreSQL", "applications"),
		managed,
	];
	expect(filterCatalog(catalog, undefined, undefined)[0]).toBe(managed);
	expect(filterCatalog(catalog, "postgres", undefined)[0]).toBe(managed);
	expect(filterCatalog(catalog, undefined, "managed")).toEqual([managed]);
	expect(filterCatalog(catalog, "rust", undefined)).not.toContain(managed);
});
