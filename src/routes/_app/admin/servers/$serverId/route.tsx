import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getServerOptions } from "#/api/generated/@tanstack/react-query.gen";
import { ServerStatusBadge } from "#/components/admin/server-status";
import { Page, PageHeader } from "#/components/shell/page";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_app/admin/servers/$serverId")({
	params: {
		parse: ({ serverId }) => ({ serverId: Number(serverId) }),
		stringify: ({ serverId }) => ({ serverId: String(serverId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getServerOptions({ path: { server: params.serverId } }),
		);
	},
	component: ServerLayout,
});

/** The server, kept fresh by the layout's loader for every tab. */
export function useServer() {
	const { serverId } = Route.useParams();
	return useSuspenseQuery(getServerOptions({ path: { server: serverId } }))
		.data;
}

const tabs = [
	{ to: "/admin/servers/$serverId", label: "overview", exact: true },
	{ to: "/admin/servers/$serverId/build", label: "build" },
	{ to: "/admin/servers/$serverId/startup", label: "startup" },
	{ to: "/admin/servers/$serverId/manage", label: "manage" },
] as const;

function ServerLayout() {
	const { t } = useTranslation();
	const server = useServer();

	return (
		<Page>
			<Link
				to="/admin/servers"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.server.back")}
			</Link>
			<PageHeader
				title={
					<span className="flex items-center gap-2">
						{server.name}
						<ServerStatusBadge status={server.status} />
					</span>
				}
				description={`${server.egg.name} · ${server.node.name} · ${server.owner.username}`}
			/>
			<nav className="flex items-center gap-1 overflow-x-auto border-b border-border">
				{tabs.map((tab) => (
					<Link
						key={tab.to}
						to={tab.to}
						params={{ serverId: server.id }}
						activeOptions={{ exact: "exact" in tab }}
						className={cn(
							"-mb-px inline-flex h-9 items-center border-b-2 border-transparent px-2 text-sm whitespace-nowrap text-fg-muted outline-none hover:text-fg",
							"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring",
							"data-[status=active]:border-fg data-[status=active]:text-fg",
						)}
					>
						{t(`admin.server.tabs.${tab.label}`)}
					</Link>
				))}
			</nav>
			<Outlet />
		</Page>
	);
}
