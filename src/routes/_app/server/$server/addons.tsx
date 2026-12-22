import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import {
	getMyServerAddonEnvironmentOptions,
	listMyServerInstalledAddonsOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	AddonEnvironment,
	AddonLoader,
	AddonProvider,
	ModpackProvider,
	MyServer,
} from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";
import { SearchInput } from "#/components/admin/search-input";
import { BrowseAddons } from "#/components/server/addons/browse";
import {
	type InstallableAddon,
	InstallDialog,
} from "#/components/server/addons/install-dialog";
import { InstalledAddons } from "#/components/server/addons/installed";
import { Modpacks } from "#/components/server/modpacks";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { DialogPresence } from "#/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { Skeleton } from "#/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "#/components/ui/tabs";
import {
	type AddonFilters,
	ANY_VERSION,
	loaderNames,
	providerNames,
	resolveTarget,
} from "#/lib/addons";
import { modpackSites } from "#/lib/modpacks";
import { textParam } from "#/lib/search";

type View = "installed" | "modpacks";

interface Search extends AddonFilters {
	view?: View;
	search?: string;
	/** Where to look for modpacks. */
	site?: ModpackProvider;
}

export const Route = createFileRoute("/_app/server/$server/addons")({
	validateSearch: (search: Record<string, unknown>): Search => ({
		view:
			search.view === "installed" || search.view === "modpacks"
				? search.view
				: undefined,
		site: oneOf(modpackSites, search.site),
		search: textParam(search.search),
		loader: oneOf(loaderNames, search.loader),
		provider: oneOf(providerNames, search.provider),
		// The router reads a version like 1.21 as a number.
		version: textParam(
			typeof search.version === "number"
				? String(search.version)
				: search.version,
		),
	}),
	component: AddonsPage,
});

function oneOf<T extends string>(
	names: Record<T, string>,
	value: unknown,
): T | undefined {
	return typeof value === "string" && Object.hasOwn(names, value)
		? (value as T)
		: undefined;
}

function AddonsPage() {
	const server = useMyServer();
	const { data: environment, error } = useQuery({
		...getMyServerAddonEnvironmentOptions({ path: { server: server.uuid } }),
		staleTime: 60_000,
	});

	if (error && !environment) {
		return <p className="text-sm text-danger">{error.message}</p>;
	}
	if (!environment) return <Skeleton className="h-64" />;
	return <Addons server={server} environment={environment} />;
}

function Addons({
	server,
	environment,
}: {
	server: MyServer;
	environment: AddonEnvironment;
}) {
	const { t } = useTranslation();
	const filters = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const account = useAccount();
	const target = resolveTarget(environment, filters);
	const [installing, setInstalling] = useState<InstallableAddon | null>(null);
	const { data: installed, error } = useQuery(
		listMyServerInstalledAddonsOptions({
			path: { server: server.uuid },
			query: { folder: target.folder },
		}),
	);

	const set = useCallback(
		(change: Partial<Search>) =>
			navigate({ search: (prev) => ({ ...prev, ...change }), replace: true }),
		[navigate],
	);
	const onSearch = useCallback(
		(search: string | undefined) => set({ search }),
		[set],
	);
	const canInstall = can(server, "file.create") && can(server, "file.update");
	// A proxy takes plugins, but has no game of its own to play a pack in.
	const takesModpacks = server.capabilities.includes("players");
	const view =
		filters.view === "modpacks" && !takesModpacks
			? "browse"
			: (filters.view ?? "browse");
	const loaders = environment.loaders.map(({ id }) => ({
		value: id,
		label: loaderNames[id],
	}));
	// The server's own version may be too new, or too old, for the list.
	const known = new Set(
		[target.gameVersion, ...environment.game_versions].filter(
			(version) => version !== undefined,
		),
	);
	const versions = [
		{ value: ANY_VERSION, label: t("server.addons.anyVersion") },
		...[...known].map((version) => ({ value: version, label: version })),
	];

	const curseforgeHint = account.root_admin ? (
		<p className="text-xs text-fg-subtle">
			<Trans
				i18nKey="server.addons.addCurseforge"
				components={{
					settings: (
						<Link
							to="/admin/settings"
							className="font-medium text-link hover:underline"
						/>
					),
				}}
			/>
		</p>
	) : null;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.addons.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{view === "modpacks"
							? t("server.modpacks.body")
							: environment.loader
								? t("server.addons.body", {
										software: [
											loaderNames[environment.loader],
											environment.game_version,
										]
											.filter(Boolean)
											.join(" "),
									})
								: t("server.addons.bodyUnknown")}
					</p>
				</div>
				<div className={view === "modpacks" ? "hidden" : "flex gap-2"}>
					<Select
						items={loaders}
						value={target.loader}
						onValueChange={(value) =>
							set({ loader: value as AddonLoader, provider: undefined })
						}
					>
						<SelectTrigger
							className="w-36"
							aria-label={t("server.addons.software")}
						/>
						<SelectContent>
							{loaders.map((item) => (
								<SelectItem key={item.value} value={item.value}>
									{item.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					{target.isProxy ? null : (
						<Select
							items={versions}
							value={target.gameVersion ?? ANY_VERSION}
							onValueChange={(value) => set({ version: value as string })}
						>
							<SelectTrigger
								className="w-32"
								aria-label={t("server.addons.gameVersion")}
							/>
							<SelectContent className="max-h-80">
								{versions.map((item) => (
									<SelectItem key={item.value} value={item.value}>
										{item.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</div>
			</div>

			<Tabs
				value={view}
				onValueChange={(value) =>
					set({
						view: value === "browse" ? undefined : (value as View),
						// What was looked for in one list means nothing in the other.
						search: undefined,
					})
				}
			>
				<TabsList>
					<TabsTrigger value="browse">{t("server.addons.browse")}</TabsTrigger>
					<TabsTrigger value="installed">
						{t("server.addons.installedTab")}
						{installed ? (
							<span className="text-fg-subtle tabular-nums">
								{installed.length}
							</span>
						) : null}
					</TabsTrigger>
					{takesModpacks ? (
						<TabsTrigger value="modpacks">
							{t("server.modpacks.title")}
						</TabsTrigger>
					) : null}
				</TabsList>
			</Tabs>

			{view === "modpacks" ? (
				<Modpacks
					server={server}
					curseforgeEnabled={environment.curseforge_enabled}
					site={filters.site}
					search={filters.search}
					onSite={(site) => set({ site })}
					onSearch={onSearch}
					curseforgeHint={curseforgeHint}
				/>
			) : view === "installed" ? (
				<InstalledAddons
					server={server.uuid}
					target={target}
					installed={installed}
					error={error}
					canInstall={canInstall}
					canRemove={can(server, "file.delete")}
					onInstall={setInstalling}
				/>
			) : target.provider ? (
				<>
					<div className="flex flex-wrap items-center gap-2">
						<SearchInput value={filters.search} onSearch={onSearch} />
						<Select
							items={target.providers.map((value) => ({
								value,
								label: providerNames[value],
							}))}
							value={target.provider}
							onValueChange={(value) =>
								set({ provider: value as AddonProvider })
							}
						>
							<SelectTrigger
								className="w-36"
								aria-label={t("server.addons.site")}
							/>
							<SelectContent>
								{target.providers.map((value) => (
									<SelectItem key={value} value={value}>
										{providerNames[value]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{target.needsCurseforgeKey ? curseforgeHint : null}
					</div>
					<BrowseAddons
						server={server.uuid}
						target={target}
						provider={target.provider}
						search={filters.search}
						installed={installed}
						canInstall={canInstall}
						onInstall={setInstalling}
					/>
				</>
			) : null}

			<DialogPresence value={installing}>
				{(addon) => (
					<InstallDialog
						key={`${addon.provider}-${addon.project_id}`}
						server={server.uuid}
						addon={addon}
						target={target}
						installed={installed}
						onClose={() => setInstalling(null)}
					/>
				)}
			</DialogPresence>
		</div>
	);
}
