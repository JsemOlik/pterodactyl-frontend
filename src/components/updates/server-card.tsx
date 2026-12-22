import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Check, Loader2, RotateCw } from "lucide-react";
import type * as React from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerResourcesOptions,
	sendMyServerPowerMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	AddonUpdate,
	ModpackUpdate,
	MyServer,
	ServerUpdates,
} from "#/api/generated/types.gen";
import { AddonIcon } from "#/components/server/addons/addon-icon";
import { ServerIcon } from "#/components/server/server-icon";
import { can } from "#/components/server/status";
import { Badge } from "#/components/ui/badge";
import { Button, buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { toast } from "#/components/ui/toaster";
import { providerNames } from "#/lib/addons";
import { formatRelative } from "#/lib/format";
import { modpackSites } from "#/lib/modpacks";
import { canUpdateAddons, canUpdateModpack } from "#/lib/updates";

/** How updating one plugin or mod is going. */
export type Progress = "waiting" | "updating" | "done" | { error: string };

export const addonKey = (server: string, addon: AddonUpdate) =>
	`${server}:${addon.provider}:${addon.project_id}`;

/** One server's updates. */
export function ServerCard({
	entry,
	progress,
	error,
	changed,
	busy,
	onUpdate,
	onModpack,
}: {
	entry: ServerUpdates;
	progress: Record<string, Progress>;
	/** What went wrong with the last check. */
	error?: string;
	/** Whether something was updated since the page was opened. */
	changed: boolean;
	/** Whether something is being updated or checked. */
	busy: boolean;
	onUpdate: (addon: AddonUpdate) => void;
	onModpack: (modpack: ModpackUpdate) => void;
}) {
	const { t } = useTranslation();
	const { server, addons, modpack } = entry;

	return (
		<Card>
			<div className="flex flex-wrap items-center gap-3.5 p-3.5">
				<ServerIcon server={server} className="size-11" />
				<div className="min-w-0 flex-1">
					<Link
						to="/server/$server"
						params={{ server: server.short_id }}
						className="block truncate text-sm font-medium text-fg hover:underline"
					>
						{server.name}
					</Link>
					<p className="text-xs text-fg-subtle">
						{entry.unavailable ??
							(entry.checked_at
								? t("updates.checked", {
										when: formatRelative(entry.checked_at),
									})
								: t("updates.neverChecked"))}
					</p>
				</div>
				{changed ? <Restart server={server} /> : null}
				{addons.length === 0 && !modpack && entry.checked_at ? (
					<Badge variant="success">{t("updates.upToDate")}</Badge>
				) : null}
			</div>
			{error ? (
				<p className="border-t border-border px-3.5 py-2.5 text-sm text-danger">
					{error}
				</p>
			) : null}
			{addons.length > 0 || modpack ? (
				<ul className="divide-y divide-border border-t border-border">
					{modpack ? (
						<Row
							item={modpack}
							site={modpackSites[modpack.provider]}
							badge={<Badge variant="accent">{t("server.modpacks.one")}</Badge>}
						>
							{canUpdateModpack(entry) ? (
								<Button
									size="sm"
									disabled={busy}
									aria-label={t("updates.updateName", { name: modpack.name })}
									onClick={() => onModpack(modpack)}
								>
									<ArrowUp />
									{t("server.addons.update")}
								</Button>
							) : null}
						</Row>
					) : null}
					{addons.map((addon) => {
						const state = progress[addonKey(server.uuid, addon)];
						return (
							<Row
								key={`${addon.provider}-${addon.project_id}`}
								item={addon}
								site={providerNames[addon.provider]}
								note={
									typeof state === "object" ? (
										<span className="text-danger">{state.error}</span>
									) : addon.needs.length > 0 ? (
										<span className="text-warning-soft-fg">
											{t("updates.needs", { names: addon.needs.join(", ") })}
										</span>
									) : null
								}
							>
								{state === "done" ? (
									<span className="flex items-center gap-1.5 text-xs text-success-soft-fg">
										<Check className="size-4" />
										{t("updates.updated")}
									</span>
								) : state === "waiting" || state === "updating" ? (
									<span className="flex items-center gap-1.5 text-xs text-fg-muted">
										{state === "updating" ? (
											<Loader2 className="size-4 animate-spin" />
										) : null}
										{t(`updates.${state}`)}
									</span>
								) : !canUpdateAddons(entry) ? null : addon.needs.length > 0 ? (
									<Link
										to="/server/$server/addons"
										params={{ server: server.short_id }}
										search={{ view: "installed" }}
										className={buttonVariants({ size: "sm" })}
									>
										{t("updates.review")}
									</Link>
								) : (
									<Button
										size="sm"
										disabled={busy}
										aria-label={t("updates.updateName", { name: addon.name })}
										onClick={() => onUpdate(addon)}
									>
										<ArrowUp />
										{typeof state === "object"
											? t("server.addons.tryAgain")
											: t("server.addons.update")}
									</Button>
								)}
							</Row>
						);
					})}
				</ul>
			) : null}
		</Card>
	);
}

function Row({
	item,
	site,
	badge,
	note,
	children,
}: {
	item: AddonUpdate | ModpackUpdate;
	site: string;
	badge?: React.ReactNode;
	note?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<li className="flex items-center gap-3.5 p-3.5">
			<AddonIcon url={item.icon_url} />
			<div className="min-w-0 flex-1">
				<p className="flex items-center gap-2">
					<a
						href={item.page_url}
						target="_blank"
						rel="noreferrer"
						className="truncate text-sm font-medium text-fg hover:underline"
					>
						{item.name}
					</a>
					{badge}
				</p>
				<p className="flex flex-wrap items-center gap-x-1.5 text-xs text-fg-subtle">
					<span className="break-all">{item.version_name}</span>
					<ArrowRight className="size-3 shrink-0" aria-hidden />
					<span className="font-medium break-all text-fg-muted">
						{item.latest_version_name}
					</span>
					<span className="ml-1.5">{site}</span>
				</p>
				{note ? <p className="mt-0.5 text-xs">{note}</p> : null}
			</div>
			<div className="flex shrink-0 items-center">{children}</div>
		</li>
	);
}

/** New versions only load when the server starts. */
function Restart({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { data } = useQuery({
		...getMyServerResourcesOptions({ path: { server: server.uuid } }),
		retry: false,
	});
	const restart = useMutation({
		...sendMyServerPowerMutation(),
		onSuccess: () =>
			toast.success(t("updates.restarting", { name: server.name })),
	});
	if (!data || data.current_state === "offline" || restart.isSuccess) {
		return null;
	}
	return (
		<div className="flex items-center gap-2.5">
			<span className="text-xs text-fg-muted">{t("updates.needsRestart")}</span>
			{can(server, "control.restart") ? (
				<Button
					size="sm"
					disabled={restart.isPending}
					onClick={() =>
						restart.mutate({
							path: { server: server.uuid },
							body: { signal: "restart" },
						})
					}
				>
					<RotateCw />
					{t("server.power.restart")}
				</Button>
			) : null}
		</div>
	);
}
