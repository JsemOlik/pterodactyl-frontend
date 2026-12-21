import type {
	Addon,
	AddonDependency,
	AddonEnvironment,
	AddonLoader,
	AddonProvider,
	AddonVersion,
	InstalledAddon,
} from "#/api/generated/types.gen";

/** In the URL, for "any version" where leaving it out means the server's own. */
export const ANY_VERSION = "any";

export const providerNames: Record<AddonProvider, string> = {
	modrinth: "Modrinth",
	curseforge: "CurseForge",
	hangar: "Hangar",
	spigot: "SpigotMC",
};

export const loaderNames: Record<AddonLoader, string> = {
	paper: "Paper",
	purpur: "Purpur",
	folia: "Folia",
	spigot: "Spigot",
	velocity: "Velocity",
	waterfall: "Waterfall",
	bungeecord: "BungeeCord",
	fabric: "Fabric",
	quilt: "Quilt",
	forge: "Forge",
	neoforge: "NeoForge",
};

export interface AddonFilters {
	loader?: AddonLoader;
	version?: string;
	provider?: AddonProvider;
}

/** What to look for: what was picked, else what the server's files say, else Paper. */
export function resolveTarget(
	environment: AddonEnvironment,
	picked: AddonFilters,
) {
	const loader = picked.loader ?? environment.loader ?? "paper";
	const option = environment.loaders.find((entry) => entry.id === loader);
	const providers = (option?.providers ?? []).filter(
		(provider) => provider !== "curseforge" || environment.curseforge_enabled,
	);
	const version =
		picked.version === ANY_VERSION
			? undefined
			: (picked.version ?? environment.game_version ?? undefined);

	return {
		loader,
		folder: option?.folder ?? ("plugins" as const),
		isProxy: option?.is_proxy ?? false,
		/** Undefined for any version, which it always is for a proxy. */
		gameVersion: option?.is_proxy ? undefined : version,
		providers,
		provider:
			picked.provider && providers.includes(picked.provider)
				? picked.provider
				: providers[0],
		/** CurseForge has things for this loader, but nobody added its key. */
		needsCurseforgeKey:
			!environment.curseforge_enabled &&
			(option?.providers.includes("curseforge") ?? false),
	};
}

export type AddonTarget = ReturnType<typeof resolveTarget>;

/** The version to suggest: the newest release the panel can install, or the newest of any kind. */
export function recommended(
	versions: AddonVersion[],
): AddonVersion | undefined {
	const installable = versions.filter((version) => version.file);
	return (
		installable.find((version) => version.channel === "release") ??
		installable[0]
	);
}

/** The version an installed add-on can be updated to, if there's a newer one. `versions` is newest first. */
export function updateFor(
	versions: AddonVersion[],
	installedId: string,
): AddonVersion | undefined {
	const latest = recommended(versions);
	if (!latest || latest.id === installedId) return undefined;
	const installed = versions.findIndex((version) => version.id === installedId);
	// One that isn't listed is older than the list goes, or for another game version.
	return installed === -1 || installed > versions.indexOf(latest)
		? latest
		: undefined;
}

export function findInstalled(
	installed: InstalledAddon[] | undefined,
	addon: Pick<Addon, "provider" | "project_id">,
): InstalledAddon | undefined {
	return installed?.find(
		({ source }) =>
			source?.provider === addon.provider &&
			source.project_id === addon.project_id,
	);
}

/** Something an add-on needs. Without a `version`, the panel can't install it. */
export interface Requirement {
	projectId: string | null;
	name: string;
	version?: AddonVersion;
}

/**
 * Everything `dependencies` need that isn't on the server yet, and what those need in turn. Each comes after what
 * it needs itself, so installing them in order works.
 */
export async function missingRequirements(
	dependencies: AddonDependency[],
	has: (projectId: string) => boolean,
	versionsOf: (projectId: string) => Promise<AddonVersion[]>,
): Promise<Requirement[]> {
	const found: Requirement[] = [];
	const seen = new Set<string>();

	async function visit(needed: AddonDependency[]) {
		for (const { project_id, name } of needed) {
			const key = project_id ?? name;
			if (seen.has(key)) continue;
			seen.add(key);
			if (project_id && has(project_id)) continue;
			const version = project_id
				? recommended(await versionsOf(project_id).catch(() => []))
				: undefined;
			if (version) await visit(version.dependencies);
			found.push({ projectId: project_id ?? null, name, version });
		}
	}

	await visit(dependencies);
	return found;
}

const compact = new Intl.NumberFormat(undefined, {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** "3.3M" */
export const formatCount = (value: number) => compact.format(value);
