import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getNodeOptions } from "#/api/generated/@tanstack/react-query.gen";
import { Page, PageHeader } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/_app/admin/nodes/$nodeId")({
	params: {
		parse: ({ nodeId }) => ({ nodeId: Number(nodeId) }),
		stringify: ({ nodeId }) => ({ nodeId: String(nodeId) }),
	},
	loader: async ({ context, params }) => {
		await context.queryClient.ensureQueryData(
			getNodeOptions({ path: { node: params.nodeId } }),
		);
	},
	component: NodeLayout,
});

/** The node, kept fresh by the layout's loader for every tab. */
export function useNode() {
	const { nodeId } = Route.useParams();
	return useSuspenseQuery(getNodeOptions({ path: { node: nodeId } })).data;
}

const tabs = [
	{ to: "/admin/nodes/$nodeId", label: "overview", exact: true },
	{ to: "/admin/nodes/$nodeId/settings", label: "settings" },
	{ to: "/admin/nodes/$nodeId/configuration", label: "configuration" },
	{ to: "/admin/nodes/$nodeId/allocations", label: "allocations" },
] as const;

function NodeLayout() {
	const { t } = useTranslation();
	const node = useNode();

	return (
		<Page>
			<Link
				to="/admin/nodes"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.node.back")}
			</Link>
			<PageHeader
				title={
					<span className="flex items-center gap-2">
						{node.name}
						{node.maintenance_mode ? (
							<Badge variant="warning">{t("admin.nodes.maintenance")}</Badge>
						) : null}
					</span>
				}
				description={
					node.description ?? `${node.location.short} · ${node.fqdn}`
				}
			/>
			<nav className="flex items-center gap-1 overflow-x-auto border-b border-border">
				{tabs.map((tab) => (
					<Link
						key={tab.to}
						to={tab.to}
						params={{ nodeId: node.id }}
						activeOptions={{ exact: "exact" in tab }}
						className={cn(
							"-mb-px inline-flex h-9 items-center border-b-2 border-transparent px-2 text-sm whitespace-nowrap text-fg-muted outline-none hover:text-fg",
							"focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring",
							"data-[status=active]:border-fg data-[status=active]:text-fg",
						)}
					>
						{t(`admin.nodes.tabs.${tab.label}`)}
					</Link>
				))}
			</nav>
			<Outlet />
		</Page>
	);
}
