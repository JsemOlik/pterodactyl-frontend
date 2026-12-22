import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUp, PackageCheck, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { checkMyServerUpdates, installMyServerAddon } from "#/api/generated";
import {
	listMyServerInstalledAddonsQueryKey,
	listMyUpdatesOptions,
	listMyUpdatesQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	AddonUpdate,
	ModpackUpdate,
	ServerUpdates,
} from "#/api/generated/types.gen";
import { InstallModpackDialog } from "#/components/server/modpacks/install-dialog";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import {
	addonKey,
	type Progress,
	ServerCard,
} from "#/components/updates/server-card";
import { countUpdates, eachLimited, updatable } from "#/lib/updates";

export const Route = createFileRoute("/_app/updates")({
	component: UpdatesPage,
});

/** The sites and Wings are asked about this many servers at once. */
const SERVERS_AT_ONCE = 3;

const messageOf = (error: unknown) =>
	error instanceof Error ? error.message : String(error);

function UpdatesPage() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { data: entries, error } = useQuery(listMyUpdatesOptions());
	const [progress, setProgress] = useState<Record<string, Progress>>({});
	const [checking, setChecking] = useState<{ done: number; total: number }>();
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [updating, setUpdating] = useState(false);
	const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
	const [modpack, setModpack] = useState<{
		entry: ServerUpdates;
		modpack: ModpackUpdate;
	} | null>(null);
	const refresh = () =>
		queryClient.invalidateQueries({ queryKey: listMyUpdatesQueryKey() });

	const update = async (
		work: { entry: ServerUpdates; addons: AddonUpdate[] }[],
	) => {
		const mark = (key: string, state: Progress) =>
			setProgress((all) => ({ ...all, [key]: state }));
		let done = 0;
		let failed = 0;
		setUpdating(true);
		for (const { entry, addons } of work) {
			for (const addon of addons) {
				mark(addonKey(entry.server.uuid, addon), "waiting");
			}
		}
		await eachLimited(work, SERVERS_AT_ONCE, async ({ entry, addons }) => {
			const { uuid } = entry.server;
			for (const addon of addons) {
				const key = addonKey(uuid, addon);
				mark(key, "updating");
				try {
					await installMyServerAddon({
						path: { server: uuid },
						body: {
							provider: addon.provider,
							project_id: addon.project_id,
							version_id: addon.latest_version_id,
							loader: addon.loader,
							game_version: addon.game_version,
							only_update: true,
						},
						throwOnError: true,
					});
					done++;
					mark(key, "done");
					setChanged((servers) => new Set(servers).add(uuid));
				} catch (error) {
					failed++;
					mark(key, { error: messageOf(error) });
				}
			}
			for (const folder of ["plugins", "mods"] as const) {
				queryClient.removeQueries({
					queryKey: listMyServerInstalledAddonsQueryKey({
						path: { server: uuid },
						query: { folder },
					}),
				});
			}
		});
		await refresh();
		setUpdating(false);
		// The updated ones are gone from the list by now.
		setProgress((all) =>
			Object.fromEntries(
				Object.entries(all).filter(([, state]) => typeof state === "object"),
			),
		);
		if (done > 0) toast.success(t("updates.doneToast", { count: done }));
		if (failed > 0) toast.error(t("updates.failedToast", { count: failed }));
	};

	const check = async (servers: ServerUpdates[]) => {
		setChecking({ done: 0, total: servers.length });
		setErrors({});
		setProgress({});
		await eachLimited(servers, SERVERS_AT_ONCE, async ({ server }) => {
			const fail = (message: string) =>
				setErrors((all) => ({ ...all, [server.uuid]: message }));
			try {
				const { data } = await checkMyServerUpdates({
					path: { server: server.uuid },
					throwOnError: true,
				});
				if (data.failed.length > 0) {
					fail(t("updates.unchecked", { names: data.failed.join(", ") }));
				}
			} catch (error) {
				fail(messageOf(error));
			}
			setChecking((now) => now && { ...now, done: now.done + 1 });
		});
		await refresh();
		setChecking(undefined);
	};

	const busy = updating || checking !== undefined;
	const usable = entries?.filter((entry) => !entry.unavailable) ?? [];
	const all = usable
		.map((entry) => ({ entry, addons: updatable(entry) }))
		.filter(({ addons }) => addons.length > 0);
	const count = all.reduce((sum, { addons }) => sum + addons.length, 0);
	// Servers with something to do first; each group stays in order of name.
	const sorted = [...(entries ?? [])].sort(
		(a, b) => Number(countUpdates([b]) > 0) - Number(countUpdates([a]) > 0),
	);

	return (
		<Page>
			<PageHeader
				title={t("updates.title")}
				description={t("updates.description")}
				actions={
					entries && entries.length > 0 ? (
						<>
							<Button
								disabled={busy || usable.length === 0}
								onClick={() => check(usable)}
							>
								<RefreshCw className={checking ? "animate-spin" : undefined} />
								{checking
									? t("updates.checking", checking)
									: t("updates.check")}
							</Button>
							{count > 0 ? (
								<Button
									variant="primary"
									disabled={busy}
									onClick={() => update(all)}
								>
									<ArrowUp />
									{updating
										? t("updates.updatingAll")
										: t("updates.updateAll", { count })}
								</Button>
							) : null}
						</>
					) : null
				}
			/>
			{error && !entries ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !entries ? (
				<div className="flex flex-col gap-3">
					<Skeleton className="h-32" />
					<Skeleton className="h-32" />
				</div>
			) : entries.length === 0 ? (
				<EmptyState icon={<PackageCheck />} title={t("updates.emptyTitle")}>
					{t("updates.emptyBody")}
				</EmptyState>
			) : (
				<div className="flex flex-col gap-3">
					{sorted.map((entry) => (
						<ServerCard
							key={entry.server.uuid}
							entry={entry}
							progress={progress}
							error={errors[entry.server.uuid]}
							changed={changed.has(entry.server.uuid) && !updating}
							busy={busy}
							onUpdate={(addon) => update([{ entry, addons: [addon] }])}
							onModpack={(pack) => setModpack({ entry, modpack: pack })}
						/>
					))}
				</div>
			)}
			<DialogPresence value={modpack}>
				{({ entry, modpack }) => (
					<InstallModpackDialog
						key={entry.server.uuid}
						server={entry.server}
						modpack={modpack}
						current={modpack}
						version={modpack.latest_version_id}
						onInstalled={refresh}
						onClose={() => setModpack(null)}
					/>
				)}
			</DialogPresence>
		</Page>
	);
}
