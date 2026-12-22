import { useQuery } from "@tanstack/react-query";
import type * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerModpackOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { ModpackProvider, MyServer } from "#/api/generated/types.gen";
import { SearchInput } from "#/components/admin/search-input";
import { can } from "#/components/server/status";
import { useStoreMyServer } from "#/components/server/use-server";
import { DialogPresence } from "#/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from "#/components/ui/select";
import { modpackSites } from "#/lib/modpacks";
import { BrowseModpacks } from "./browse";
import { CurrentModpack } from "./current";
import {
	type InstallableModpack,
	InstallModpackDialog,
} from "./install-dialog";

/** The modpack the server runs, and the ones it could. */
export function Modpacks({
	server,
	curseforgeEnabled,
	site,
	search,
	onSite,
	onSearch,
	curseforgeHint,
}: {
	server: MyServer;
	curseforgeEnabled: boolean;
	site: ModpackProvider | undefined;
	search: string | undefined;
	onSite: (site: ModpackProvider) => void;
	onSearch: (search: string | undefined) => void;
	/** Shown next to the sites while CurseForge has no key. */
	curseforgeHint: React.ReactNode;
}) {
	const { t } = useTranslation();
	const store = useStoreMyServer();
	const [installing, setInstalling] = useState<InstallableModpack | null>(null);
	// While it installs, the panel answers nothing about the server's files.
	const usable = !server.status;
	const { data, error } = useQuery({
		...getMyServerModpackOptions({ path: { server: server.uuid } }),
		enabled: usable,
	});

	const canRemove = can(server, "settings.reinstall");
	const canInstall =
		usable &&
		canRemove &&
		can(server, "file.create") &&
		can(server, "file.update") &&
		can(server, "file.delete");
	const sites = (Object.keys(modpackSites) as ModpackProvider[])
		.filter((value) => value !== "curseforge" || curseforgeEnabled)
		.map((value) => ({ value, label: modpackSites[value] }));
	const provider =
		sites.find(({ value }) => value === site)?.value ?? "modrinth";

	return (
		<>
			{error ? <p className="text-sm text-danger">{error.message}</p> : null}
			{data?.modpack ? (
				<CurrentModpack
					server={server.uuid}
					modpack={data.modpack}
					canInstall={canInstall}
					canRemove={canRemove}
					onInstall={setInstalling}
				/>
			) : null}
			<div className="flex flex-wrap items-center gap-2">
				<SearchInput value={search} onSearch={onSearch} />
				<Select
					items={sites}
					value={provider}
					onValueChange={(value) => onSite(value as ModpackProvider)}
				>
					<SelectTrigger
						className="w-40"
						aria-label={t("server.addons.site")}
					/>
					<SelectContent>
						{sites.map(({ value, label }) => (
							<SelectItem key={value} value={value}>
								{label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{curseforgeEnabled ? null : curseforgeHint}
			</div>
			<BrowseModpacks
				server={server.uuid}
				provider={provider}
				search={search}
				canInstall={canInstall}
				onInstall={setInstalling}
			/>
			<DialogPresence value={installing}>
				{(modpack) => (
					<InstallModpackDialog
						key={`${modpack.provider}-${modpack.project_id}`}
						server={server}
						modpack={modpack}
						current={data?.modpack}
						// Shows the installing page in place of the tab.
						onInstalled={store}
						onClose={() => setInstalling(null)}
					/>
				)}
			</DialogPresence>
		</>
	);
}
