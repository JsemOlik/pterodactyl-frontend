import {
	createFileRoute,
	Link,
	Navigate,
	Outlet,
	useMatches,
} from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getMyServerOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { ServerIcon } from "#/components/server/server-icon";
import {
	ServerSocketProvider,
	useServerSocket,
} from "#/components/server/socket";
import { PowerButtons, PowerStateIndicator } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { Page } from "#/components/shell/page";
import { TabNav, tabLinkClass } from "#/components/shell/tab-nav";
import { kinds } from "#/kinds";
import { availableTabs } from "#/kinds/tabs";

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
	const segment = useMatches({
		select: (matches) => matches.at(-1)?.pathname.split("/")[3],
	});
	const tabs = availableTabs(server);
	if (segment && !tabs.some((tab) => tab.id === segment)) {
		return (
			<Navigate
				to="/server/$server"
				params={{ server: server.short_id }}
				replace
			/>
		);
	}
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
				<Tabs server={server} tabs={tabs} />
				<Outlet />
			</Page>
		</ServerSocketProvider>
	);
}

function Header({ server }: { server: MyServer }) {
	const { state } = useServerSocket();
	return (
		<header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
			<div className="flex min-w-0 items-center gap-3.5">
				<ServerIcon server={server} className="size-12 text-xl" />
				<div className="flex min-w-0 flex-col gap-1.5">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
						<h1 className="text-xl font-semibold tracking-tight text-fg">
							{server.name}
						</h1>
						{server.status ? null : <PowerStateIndicator state={state} />}
					</div>
					{server.description ? (
						<p className="truncate text-sm text-fg-muted">
							{server.description}
						</p>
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

function Tabs({
	server,
	tabs,
}: {
	server: MyServer;
	tabs: ReturnType<typeof availableTabs>;
}) {
	const { t } = useTranslation();
	const params = { server: server.short_id };
	const { icon: Icon, label } = kinds[server.kind];
	return (
		<TabNav>
			<Link
				to="/server/$server"
				params={params}
				activeOptions={{ exact: true }}
				className={tabLinkClass}
			>
				<Icon />
				{t(label)}
			</Link>
			{tabs.map(({ id, icon: TabIcon }) => (
				<Link
					key={id}
					to={`/server/$server/${id}`}
					params={params}
					className={tabLinkClass}
				>
					<TabIcon />
					{t(`server.tabs.${id}`)}
				</Link>
			))}
		</TabNav>
	);
}
