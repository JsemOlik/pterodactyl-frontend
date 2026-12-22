import type { ModpackProvider } from "#/api/generated/types.gen";

export const modpackSites: Record<ModpackProvider, string> = {
	modrinth: "Modrinth",
	curseforge: "CurseForge",
	ftb: "Feed the Beast",
};

/** What most packs need at the least, in MiB, for sites that don't say. */
const USUAL_MEMORY = 4096;

/**
 * The memory the pack should have, in MiB, when the server has less. A limit
 * of 0 is no limit.
 */
export function memoryShortfall(
	limit: number,
	recommended: number | null | undefined,
): number | undefined {
	const needed = recommended ?? USUAL_MEMORY;
	return limit > 0 && limit < needed ? needed : undefined;
}
