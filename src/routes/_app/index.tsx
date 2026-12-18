import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Cpu, HardDrive, MemoryStick, Server, Users } from "lucide-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
	getMyServerResourcesOptions,
	listMyServersOptions,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { useAccount } from "#/api/use-account";
import { SearchInput } from "#/components/admin/search-input";
import { Pagination } from "#/components/pagination";
import { usePlayers } from "#/components/server/players";
import { ServerIcon } from "#/components/server/server-icon";
import { PowerStateIndicator } from "#/components/server/status";
import { addressOf } from "#/components/server/use-server";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Skeleton } from "#/components/ui/skeleton";
import { pageParam, textParam } from "#/lib/search";
import { formatBytes } from "#/lib/units";
import { cn } from "#/lib/utils";
import type { PowerState } from "#/lib/wings-socket";

export const Route = createFileRoute("/_app/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { search?: string; all?: boolean; page?: number } => ({
		search: textParam(search.search),
		all: search.all === true || search.all === "true" ? true : undefined,
		page: pageParam(search.page),
	}),
	component: ServersPage,
});

function ServersPage() {
	const { t } = useTranslation();
	const account = useAccount();
	const navigate = useNavigate({ from: Route.fullPath });
	const { search, all, page = 1 } = Route.useSearch();
	const scope = all && account.root_admin ? "all" : "mine";
	const { data, isPending } = useQuery({
		...listMyServersOptions({ query: { search, scope, page } }),
		placeholderData: keepPreviousData,
	});
	const onSearch = useCallback(
		(value: string | undefined) =>
			navigate({
				search: (prev) => ({ ...prev, search: value, page: undefined }),
				replace: true,
			}),
		[navigate],
	);
	const empty = data?.total === 0 && !search;

	return (
		<Page>
			<PageHeader
				title={t("servers.title")}
				description={t("servers.description")}
			/>
			<div className="flex flex-wrap items-center gap-2">
				<SearchInput value={search} onSearch={onSearch} />
				{account.root_admin ? (
					<fieldset className="inline-flex rounded-md border border-border p-0.5">
						<legend className="sr-only">{t("servers.scope")}</legend>
						{(["mine", "all"] as const).map((option) => (
							<button
								key={option}
								type="button"
								aria-pressed={scope === option}
								className={cn(
									"h-7 rounded px-2.5 text-xs text-fg-muted hover:text-fg",
									"aria-pressed:bg-active aria-pressed:text-fg",
								)}
								onClick={() =>
									navigate({
										search: (prev) => ({
											...prev,
											all: option === "all" ? true : undefined,
											page: undefined,
										}),
									})
								}
							>
								{t(`servers.scopes.${option}`)}
							</button>
						))}
					</fieldset>
				) : null}
			</div>
			{isPending || !data ? (
				<div className="flex flex-col gap-2">
					<Skeleton className="h-16" />
					<Skeleton className="h-16" />
				</div>
			) : empty ? (
				<EmptyState icon={<Server />} title={t("servers.emptyTitle")}>
					{t(scope === "all" ? "servers.emptyAllBody" : "servers.emptyBody")}
				</EmptyState>
			) : data.total === 0 ? (
				<p className="py-8 text-center text-sm text-fg-muted">
					{t("servers.noResults")}
				</p>
			) : (
				<>
					<ul className="flex flex-col gap-2">
						{data.data.map((server) => (
							<ServerRow key={server.uuid} server={server} />
						))}
					</ul>
					<Pagination page={data.current_page} lastPage={data.last_page} />
				</>
			)}
		</Page>
	);
}

function ServerRow({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const blocked =
		server.status ??
		(server.is_node_under_maintenance
			? "maintenance"
			: server.is_transferring
				? "transferring"
				: null);
	const { data: resources, isError } = useQuery({
		...getMyServerResourcesOptions({ path: { server: server.uuid } }),
		enabled: !blocked,
		refetchInterval: 20_000,
		retry: false,
	});
	const state = (resources?.current_state ?? null) as PowerState | null;
	const running = state !== null && state !== "offline";
	const players = usePlayers(server, state === "running");

	return (
		<li>
			<Link
				to="/server/$server"
				params={{ server: server.short_id }}
				className="flex flex-col gap-3 rounded-lg border border-border bg-surface px-4 py-3 outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center"
			>
				<div className="flex min-w-0 flex-1 items-center gap-3">
					<ServerIcon server={server} />
					<div className="min-w-0 flex-1">
						<p className="truncate font-medium text-fg">{server.name}</p>
						<p className="truncate text-xs text-fg-muted">
							<span className="font-mono">{addressOf(server)}</span>
							{server.description ? ` · ${server.description}` : null}
						</p>
					</div>
				</div>
				{blocked ? (
					<Badge
						variant={
							blocked === "installing" || blocked === "transferring"
								? "warning"
								: "danger"
						}
					>
						{t(`server.notice.${blocked}.badge`)}
					</Badge>
				) : (
					<div className="flex items-center gap-4 text-xs text-fg-muted">
						{players ? (
							<Usage icon={<Users />} label={t("server.stats.players")}>
								{players.online}/{players.max}
							</Usage>
						) : null}
						{running && resources ? (
							<>
								<Usage icon={<Cpu />} label={t("server.stats.cpu")}>
									{resources.resources.cpu_absolute.toFixed(0)}%
								</Usage>
								<Usage icon={<MemoryStick />} label={t("server.stats.memory")}>
									{formatBytes(resources.resources.memory_bytes)}
								</Usage>
							</>
						) : null}
						{resources ? (
							<Usage icon={<HardDrive />} label={t("server.stats.disk")}>
								{formatBytes(resources.resources.disk_bytes)}
							</Usage>
						) : null}
						{isError ? (
							<span className="text-xs text-fg-subtle">
								{t("servers.unavailable")}
							</span>
						) : (
							<PowerStateIndicator state={state} className="w-20" />
						)}
					</div>
				)}
			</Link>
		</li>
	);
}

function Usage({
	icon,
	label,
	children,
}: {
	icon: React.ReactNode;
	label: string;
	children: React.ReactNode;
}) {
	return (
		<span className="flex items-center gap-1 font-mono tabular-nums [&_svg]:size-3.5 [&_svg]:text-fg-subtle">
			{icon}
			<span className="sr-only">{label}</span>
			{children}
		</span>
	);
}
