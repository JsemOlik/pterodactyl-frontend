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
import { textParam } from "#/lib/search";

interface Search extends AddonFilters {
	view?: "installed";
	search?: string;
}

export const Route = createFileRoute("/_app/server/$server/addons")({
	validateSearch: (search: Record<string, unknown>): Search => ({
		view: search.view === "installed" ? "installed" : undefined,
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
	const view = filters.view ?? "browse";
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

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.addons.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{environment.loader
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
				<div className="flex gap-2">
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
					set({ view: value === "installed" ? "installed" : undefined })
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
				</TabsList>
			</Tabs>

			{view === "installed" ? (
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
						{target.needsCurseforgeKey && account.root_admin ? (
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
						) : null}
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
