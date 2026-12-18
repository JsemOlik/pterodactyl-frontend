import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	deleteServerMutation,
	getServerQueryKey,
	listServersQueryKey,
	reinstallServerMutation,
	startServerTransferMutation,
	suspendServerMutation,
	unsuspendServerMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { TransferDialog } from "#/components/admin/transfer-dialog";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import { toast } from "#/components/ui/toaster";
import { useServer } from "./route";

export const Route = createFileRoute("/_app/admin/servers/$serverId/manage")({
	component: ServerManage,
});

type Confirming =
	| "suspend"
	| "unsuspend"
	| "reinstall"
	| "transfer"
	| "delete"
	| "force";

function ServerManage() {
	const { t } = useTranslation();
	const server = useServer();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [confirming, setConfirming] = useState<Confirming | null>(null);
	const path = { server: server.id };

	const store = async (saved: ServerResource, message: string) => {
		queryClient.setQueryData(getServerQueryKey({ path }), saved);
		await queryClient.invalidateQueries({ queryKey: listServersQueryKey() });
		toast.success(message);
		setConfirming(null);
	};
	const suspend = useMutation({
		...suspendServerMutation(),
		onSuccess: (saved) => store(saved, t("admin.server.suspended")),
	});
	const unsuspend = useMutation({
		...unsuspendServerMutation(),
		onSuccess: (saved) => store(saved, t("admin.server.unsuspended")),
	});
	const reinstall = useMutation({
		...reinstallServerMutation(),
		onSuccess: (saved) => store(saved, t("admin.server.reinstalling")),
	});
	const transfer = useMutation({
		...startServerTransferMutation(),
		onSuccess: (saved) => store(saved, t("admin.transfer.startedToast")),
	});
	const remove = useMutation({
		...deleteServerMutation(),
		onSuccess: async () => {
			toast.success(t("admin.server.deleted"));
			queryClient.removeQueries({ queryKey: getServerQueryKey({ path }) });
			await queryClient.invalidateQueries({ queryKey: listServersQueryKey() });
			await navigate({ to: "/admin/servers" });
		},
		// Wings being unreachable is the one failure deleting anyway gets past.
		onError: (error) => {
			if (isApiError(error) && error.status === 502) setConfirming("force");
		},
	});

	const suspended = server.status === "suspended";
	const moving = server.transfer != null;
	const busy =
		server.status === "installing" ||
		server.status === "restoring_backup" ||
		moving;

	return (
		<div className="flex flex-col gap-6">
			<SettingsSection
				title={t(
					suspended
						? "admin.server.unsuspendTitle"
						: "admin.server.suspendTitle",
				)}
				description={t(
					suspended ? "admin.server.unsuspendBody" : "admin.server.suspendBody",
				)}
			>
				<Button
					variant={suspended ? "secondary" : "danger"}
					disabled={busy && !suspended}
					onClick={() => setConfirming(suspended ? "unsuspend" : "suspend")}
				>
					{t(suspended ? "admin.server.unsuspend" : "admin.server.suspend")}
				</Button>
			</SettingsSection>
			<SettingsSection
				title={t("admin.server.reinstallTitle")}
				description={t("admin.server.reinstallBody")}
			>
				<Button
					variant="secondary"
					disabled={busy || suspended}
					onClick={() => setConfirming("reinstall")}
				>
					{t("admin.server.reinstall")}
				</Button>
				{suspended ? (
					<p className="mt-2 text-xs text-fg-subtle">
						{t("admin.server.reinstallSuspended")}
					</p>
				) : null}
			</SettingsSection>
			<SettingsSection
				title={t("admin.transfer.sectionTitle")}
				description={t("admin.transfer.sectionBody")}
			>
				<Button
					variant="secondary"
					disabled={busy || server.installed_at == null}
					onClick={() => setConfirming("transfer")}
				>
					{t("admin.transfer.open")}
				</Button>
				{moving ? (
					<p className="mt-2 text-xs text-fg-subtle">
						{t("admin.transfer.alreadyMoving")}
					</p>
				) : null}
			</SettingsSection>
			<SettingsSection
				title={t("admin.server.deleteTitle")}
				description={t("admin.server.deleteBody")}
			>
				<Button
					variant="danger"
					disabled={moving}
					onClick={() => setConfirming("delete")}
				>
					{t("common.delete")}
				</Button>
			</SettingsSection>

			<ConfirmDialog
				open={confirming === "suspend"}
				onOpenChange={(open) => !open && setConfirming(null)}
				title={t("admin.server.suspendConfirmTitle", { name: server.name })}
				description={t("admin.server.suspendConfirmBody")}
				confirmLabel={t("admin.server.suspend")}
				pending={suspend.isPending}
				onConfirm={() => suspend.mutateAsync({ path })}
			/>
			<ConfirmDialog
				open={confirming === "unsuspend"}
				onOpenChange={(open) => !open && setConfirming(null)}
				title={t("admin.server.unsuspendConfirmTitle", { name: server.name })}
				description={t("admin.server.unsuspendConfirmBody")}
				confirmLabel={t("admin.server.unsuspend")}
				pending={unsuspend.isPending}
				onConfirm={() => unsuspend.mutateAsync({ path })}
			/>
			<ConfirmDialog
				open={confirming === "reinstall"}
				onOpenChange={(open) => !open && setConfirming(null)}
				title={t("admin.server.reinstallConfirmTitle", { name: server.name })}
				description={t("admin.server.reinstallConfirmBody")}
				confirmLabel={t("admin.server.reinstall")}
				pending={reinstall.isPending}
				onConfirm={() => reinstall.mutateAsync({ path })}
			/>
			<DialogPresence value={confirming === "transfer"}>
				{() => (
					<TransferDialog
						server={server}
						onClose={() => setConfirming(null)}
						onSubmit={(body) => transfer.mutateAsync({ path, body })}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={confirming === "delete"}
				onOpenChange={(open) => !open && setConfirming(null)}
				title={t("admin.server.deleteConfirmTitle", { name: server.name })}
				description={t("admin.server.deleteConfirmBody")}
				confirmLabel={t("common.delete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path })}
			/>
			<ConfirmDialog
				open={confirming === "force"}
				onOpenChange={(open) => !open && setConfirming(null)}
				title={t("admin.server.forceTitle")}
				description={t("admin.server.forceBody", { node: server.node.name })}
				confirmLabel={t("admin.server.forceDelete")}
				pending={remove.isPending}
				onConfirm={() => remove.mutateAsync({ path, query: { force: true } })}
			/>
		</div>
	);
}
