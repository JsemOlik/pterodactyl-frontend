import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
	createNodeMutation,
	listNodesQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import { NodeForm, newNode } from "#/components/admin/node-form";
import { Page, PageHeader } from "#/components/shell/page";
import { toast } from "#/components/ui/toaster";
import { idParam } from "#/lib/search";

export const Route = createFileRoute("/_app/admin/nodes/new")({
	validateSearch: (search: Record<string, unknown>): { location?: number } => ({
		location: idParam(search.location),
	}),
	component: NewNodePage,
});

function NewNodePage() {
	const { t } = useTranslation();
	const { location } = Route.useSearch();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation(createNodeMutation());

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<Link
				to="/admin/nodes"
				className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
			>
				<ChevronLeft className="size-4" />
				{t("admin.node.back")}
			</Link>
			<PageHeader
				title={t("admin.nodes.createTitle")}
				description={t("admin.nodes.createDescription")}
			/>
			<NodeForm
				initial={newNode(location)}
				submitLabel={t("admin.nodeForm.create")}
				onSubmit={async (body) => {
					const node = await create.mutateAsync({ body });
					await queryClient.invalidateQueries({
						queryKey: listNodesQueryKey(),
					});
					toast.success(t("admin.nodes.created"));
					await navigate({
						to: "/admin/nodes/$nodeId/configuration",
						params: { nodeId: node.id },
					});
				}}
			/>
		</Page>
	);
}
