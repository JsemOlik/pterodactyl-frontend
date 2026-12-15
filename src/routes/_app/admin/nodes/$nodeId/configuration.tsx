import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createNodeDeployKeyMutation,
	getNodeConfigurationOptions,
	getNodeConfigurationQueryKey,
	getNodeQueryKey,
	resetNodeTokenMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import { SettingsSection } from "#/components/account/section";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { CopyButton } from "#/components/copy-button";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { formatDateTime } from "#/lib/format";
import { useNode } from "./route";

export const Route = createFileRoute("/_app/admin/nodes/$nodeId/configuration")(
	{ component: NodeConfiguration },
);

function NodeConfiguration() {
	const { t } = useTranslation();
	const node = useNode();
	const queryClient = useQueryClient();
	const deployKey = useMutation(createNodeDeployKeyMutation());
	const [showFile, setShowFile] = useState(false);
	const [resetting, setResetting] = useState(false);
	// The file holds the node's token, so it's only fetched when asked for.
	const configuration = useQuery({
		...getNodeConfigurationOptions({ path: { node: node.id } }),
		enabled: showFile,
		staleTime: 0,
		gcTime: 0,
	});
	const reset = useMutation({
		...resetNodeTokenMutation(),
		onSuccess: async ({ node: saved, wings_updated }) => {
			queryClient.setQueryData(
				getNodeQueryKey({ path: { node: node.id } }),
				saved,
			);
			await queryClient.invalidateQueries({
				queryKey: getNodeConfigurationQueryKey({ path: { node: node.id } }),
			});
			deployKey.reset();
			if (wings_updated) toast.success(t("admin.node.configuration.resetDone"));
			else toast.warning(t("admin.node.configuration.resetDoneWingsDown"));
		},
	});

	return (
		<div className="flex flex-col gap-6">
			<SettingsSection
				title={t("admin.node.configuration.deployTitle")}
				description={t("admin.node.configuration.deployBody")}
			>
				{deployKey.data ? (
					<div className="flex flex-col gap-3">
						<code className="rounded-lg border border-border bg-surface-sunken p-3 font-mono text-xs break-all">
							{deployKey.data.command}
						</code>
						<div className="flex items-center justify-between gap-3">
							<p className="text-xs text-fg-subtle">
								{t("admin.node.configuration.deployExpires", {
									time: formatDateTime(deployKey.data.expires_at),
								})}
							</p>
							<CopyButton value={deployKey.data.command} />
						</div>
					</div>
				) : (
					<Button
						disabled={deployKey.isPending}
						onClick={() => deployKey.mutate({ path: { node: node.id } })}
					>
						{t("admin.node.configuration.deployButton")}
					</Button>
				)}
			</SettingsSection>

			<SettingsSection
				title={t("admin.node.configuration.fileTitle")}
				description={t("admin.node.configuration.fileBody")}
			>
				{!showFile ? (
					<Button onClick={() => setShowFile(true)}>
						{t("admin.node.configuration.show")}
					</Button>
				) : configuration.data ? (
					<div className="flex flex-col gap-3">
						<pre className="max-h-96 overflow-auto rounded-lg border border-border bg-surface-sunken p-3 font-mono text-xs">
							{configuration.data.yaml}
						</pre>
						<div className="flex justify-end">
							<CopyButton value={configuration.data.yaml} />
						</div>
					</div>
				) : (
					<Skeleton className="h-40" />
				)}
			</SettingsSection>

			<SettingsSection
				title={t("admin.node.configuration.resetTitle")}
				description={t("admin.node.configuration.resetBody")}
			>
				<Button variant="danger" onClick={() => setResetting(true)}>
					{t("admin.node.configuration.resetButton")}
				</Button>
			</SettingsSection>
			<ConfirmDialog
				open={resetting}
				onOpenChange={setResetting}
				title={t("admin.node.configuration.resetConfirmTitle", {
					name: node.name,
				})}
				description={t("admin.node.configuration.resetConfirmBody")}
				confirmLabel={t("admin.node.configuration.resetButton")}
				pending={reset.isPending}
				onConfirm={() => reset.mutateAsync({ path: { node: node.id } })}
			/>
		</div>
	);
}
