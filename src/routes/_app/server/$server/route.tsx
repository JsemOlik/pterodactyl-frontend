import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
	Archive,
	CalendarClock,
	ChevronLeft,
	Database,
	FolderOpen,
	History,
	Network,
	Settings,
	SlidersHorizontal,
	SquareTerminal,
	Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getMyServerOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { CopyButton } from "#/components/copy-button";
import {
	ServerSocketProvider,
	useServerSocket,
} from "#/components/server/socket";
import {
	can,
	PowerButtons,
	PowerStateIndicator,
} from "#/components/server/status";
import { addressOf, useMyServer } from "#/components/server/use-server";
import { Page } from "#/components/shell/page";
import { TabNav, tabLinkClass } from "#/components/shell/tab-nav";

export const Route = createFileRoute("/_app/server/$server")({
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getMyServerOptions({ path: { server: params.server } }),
		);
	},
	component: ServerLayout,
});

function ServerLayout() {
	const { t } = useTranslation();
	const server = useMyServer();
	return (
		<ServerSocketProvider server={server.uuid}>
			<Page>
				<Link
					to="/"
					className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
				>
					<ChevronLeft className="size-4" />
					{t("server.back")}
				</Link>
				<Header server={server} />
				<Notice server={server} />
				<Tabs server={server} />
				<Outlet />
			</Page>
		</ServerSocketProvider>
	);
}

function Header({ server }: { server: MyServer }) {
	const { state } = useServerSocket();
	const address = addressOf(server);
	return (
		<header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
			<div className="flex min-w-0 flex-col gap-1.5">
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
					<h1 className="text-xl font-semibold tracking-tight text-fg">
						{server.name}
					</h1>
					{server.status ? null : <PowerStateIndicator state={state} />}
				</div>
				<div className="flex flex-wrap items-center gap-x-3 text-sm text-fg-muted">
					<span className="flex items-center gap-1">
						<code className="font-mono text-xs">{address}</code>
						<CopyButton
							value={address}
							iconOnly
							variant="ghost"
							size="icon-sm"
						/>
					</span>
					{server.description ? (
						<span className="truncate">{server.description}</span>
					) : null}
				</div>
			</div>
			<PowerButtons server={server} />
		</header>
	);
}

/** Why most of the server's pages are unavailable right now, if they are. */
function Notice({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const reason = server.is_node_under_maintenance
		? "maintenance"
		: server.is_transferring
			? "transferring"
			: server.status;
	if (!reason) return null;
	const danger = reason === "suspended" || reason.endsWith("failed");
	return (
		<div
			className={
				danger
					? "rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger-soft-fg"
					: "rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning-soft-fg"
			}
		>
			<p className="font-medium">{t(`server.notice.${reason}.title`)}</p>
			<p className="mt-0.5 opacity-90">{t(`server.notice.${reason}.body`)}</p>
		</div>
	);
}

function Tabs({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	return (
		<TabNav>
			<Link
				to="/server/$server"
				params={params}
				activeOptions={{ exact: true }}
				className={tabLinkClass}
			>
				<SquareTerminal />
				{t("server.tabs.console")}
			</Link>
			{can(server, "file.read") ? (
				<Link
					to="/server/$server/files"
					params={params}
					className={tabLinkClass}
				>
					<FolderOpen />
					{t("server.tabs.files")}
				</Link>
			) : null}
			{can(server, "user.read") ? (
				<Link
					to="/server/$server/users"
					params={params}
					className={tabLinkClass}
				>
					<Users />
					{t("server.tabs.users")}
				</Link>
			) : null}
			{can(server, "backup.read") ? (
				<Link
					to="/server/$server/backups"
					params={params}
					className={tabLinkClass}
				>
					<Archive />
					{t("server.tabs.backups")}
				</Link>
			) : null}
			{can(server, "database.read") ? (
				<Link
					to="/server/$server/databases"
					params={params}
					className={tabLinkClass}
				>
					<Database />
					{t("server.tabs.databases")}
				</Link>
			) : null}
			{can(server, "schedule.read") ? (
				<Link
					to="/server/$server/schedules"
					params={params}
					className={tabLinkClass}
				>
					<CalendarClock />
					{t("server.tabs.schedules")}
				</Link>
			) : null}
			{can(server, "startup.read") ? (
				<Link
					to="/server/$server/startup"
					params={params}
					className={tabLinkClass}
				>
					<SlidersHorizontal />
					{t("server.tabs.startup")}
				</Link>
			) : null}
			{can(server, "allocation.read") ? (
				<Link
					to="/server/$server/network"
					params={params}
					className={tabLinkClass}
				>
					<Network />
					{t("server.tabs.network")}
				</Link>
			) : null}
			{can(server, "activity.read") ? (
				<Link
					to="/server/$server/activity"
					params={params}
					className={tabLinkClass}
				>
					<History />
					{t("server.tabs.activity")}
				</Link>
			) : null}
			{can(server, "settings.rename") || can(server, "settings.reinstall") ? (
				<Link
					to="/server/$server/settings"
					params={params}
					className={tabLinkClass}
				>
					<Settings />
					{t("server.tabs.settings")}
				</Link>
			) : null}
		</TabNav>
	);
}
