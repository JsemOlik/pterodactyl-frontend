import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	deleteNodeMutation,
	getNodeQueryKey,
	listNodesQueryKey,
	updateNodeMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { SettingsSection } from "#/components/account/section";
import { NodeForm, nodeInput } from "#/components/admin/node-form";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { useNode } from "./route";

export const Route = createFileRoute("/_app/admin/nodes/$nodeId/settings")({
	component: NodeSettings,
});

function NodeSettings() {
	const { t } = useTranslation();
	const node = useNode();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const update = useMutation(updateNodeMutation());
	const [deleting, setDeleting] = useState(false);
	const remove = useMutation({
		...deleteNodeMutation(),
		onSuccess: async () => {
			toast.success(t("admin.node.deleted"));
			queryClient.removeQueries({
				queryKey: getNodeQueryKey({ path: { node: node.id } }),
			});
			await queryClient.invalidateQueries({ queryKey: listNodesQueryKey() });
			await navigate({ to: "/admin/nodes" });
		},
	});

	return (
		<div className="flex flex-col gap-6">
			<NodeForm
				initial={nodeInput(node)}
				submitLabel={t("admin.nodeForm.save")}
				onSubmit={async (body) => {
					const { node: saved, wings_updated } = await update.mutateAsync({
						path: { node: node.id },
						body,
					});
					queryClient.setQueryData(
						getNodeQueryKey({ path: { node: node.id } }),
						saved,
					);
					await queryClient.invalidateQueries({
						queryKey: listNodesQueryKey(),
					});
					if (wings_updated) toast.success(t("admin.node.saved"));
					else toast.warning(t("admin.node.savedWingsDown"));
				}}
			/>
			<SettingsSection
				title={t("admin.node.deleteTitle")}
				description={t("admin.node.deleteBody")}
			>
				<Button variant="danger" onClick={() => setDeleting(true)}>
					{t("common.delete")}
				</Button>
			</SettingsSection>
			<ConfirmDialog
				open={deleting}
				onOpenChange={setDeleting}
				title={t("admin.node.deleteConfirmTitle", { name: node.name })}
				description={t("admin.node.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path: { node: node.id } })}
			/>
		</div>
	);
}
