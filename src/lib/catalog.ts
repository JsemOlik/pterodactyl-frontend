import type { CatalogEgg } from "#/api/generated/types.gen";

/**
 * The catalog's eggs that match every word of the search, in the category (when one is picked). Managed eggs come first. Eggs whose name
 * matches come before ones that only match by description, each group sorted by name.
 */
export function filterCatalog(
	eggs: CatalogEgg[],
	search: string | undefined,
	category: string | undefined,
): CatalogEgg[] {
	const words = (search ?? "").toLowerCase().split(/\s+/).filter(Boolean);
	const matchesAll = (text: string) =>
		words.every((word) => text.includes(word));

	return eggs
		.filter((egg) => !category || egg.category === category)
		.map((egg) => ({
			egg,
			byName: matchesAll(egg.name.toLowerCase()),
			any: matchesAll(`${egg.name} ${egg.description} ${egg.id}`.toLowerCase()),
		}))
		.filter((match) => match.any)
		.sort(
			(a, b) =>
				Number(b.egg.category === "managed") -
					Number(a.egg.category === "managed") ||
				Number(b.byName) - Number(a.byName) ||
				a.egg.name.localeCompare(b.egg.name, undefined, {
					sensitivity: "base",
				}),
		)
		.map((match) => match.egg);
}

/** The categories eggs use, most common first. */
export function catalogCategories(eggs: CatalogEgg[]): string[] {
	const counts = new Map<string, number>();
	for (const egg of eggs) {
		if (egg.category)
			counts.set(egg.category, (counts.get(egg.category) ?? 0) + 1);
	}
	return [...counts.entries()]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.map(([category]) => category);
}
