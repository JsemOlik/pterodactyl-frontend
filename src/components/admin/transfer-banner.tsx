import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	cancelServerTransferMutation,
	getServerQueryKey,
	listServersQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { ServerResource } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { Button } from "#/components/ui/button";
import { toast } from "#/components/ui/toaster";
import { formatDateTime, formatRelative } from "#/lib/format";

/**
 * Says the server is moving, and how the move ended once it has: it moved when its node changed, and otherwise
 * stayed where it was.
 */
export function TransferBanner({ server }: { server: ServerResource }) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const [cancelling, setCancelling] = useState(false);
	const path = { server: server.id };
	const watching = useRef<{ from: number; to: string } | null>(null);
	const cancel = useMutation({
		...cancelServerTransferMutation(),
		onSuccess: async (saved) => {
			watching.current = null;
			queryClient.setQueryData(getServerQueryKey({ path }), saved);
			await queryClient.invalidateQueries({ queryKey: listServersQueryKey() });
			toast.success(t("admin.transfer.cancelled"));
		},
	});

	useEffect(() => {
		if (server.transfer) {
			watching.current = {
				from: server.transfer.old_node.id,
				to: server.transfer.new_node.name,
			};
			return;
		}
		const ended = watching.current;
		if (!ended) return;
		watching.current = null;
		void queryClient.invalidateQueries({ queryKey: listServersQueryKey() });
		if (server.node.id !== ended.from) {
			toast.success(t("admin.transfer.done", { node: server.node.name }));
		} else {
			toast.error(t("admin.transfer.failed", { node: ended.to }));
		}
	}, [server.transfer, server.node, queryClient, t]);

	const transfer = server.transfer;
	if (!transfer) return null;

	return (
		<div className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning-soft-fg">
			<Loader2 aria-hidden className="size-4 shrink-0 animate-spin" />
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="flex flex-wrap items-center gap-1.5 font-medium">
					{t("admin.transfer.moving")}
					<span className="inline-flex items-center gap-1">
						{transfer.old_node.name}
						<ArrowRight
							aria-label={t("admin.transfer.to")}
							className="size-3.5"
						/>
						{transfer.new_node.name}
					</span>
				</span>
				<span className="text-xs opacity-90">
					<time
						dateTime={transfer.started_at}
						title={formatDateTime(transfer.started_at)}
					>
						{t("admin.transfer.started", {
							date: formatRelative(transfer.started_at),
						})}
					</time>{" "}
					{t("admin.transfer.watch")}
				</span>
			</div>
			<Button variant="secondary" size="sm" onClick={() => setCancelling(true)}>
				{t("admin.transfer.cancel")}
			</Button>
			<ConfirmDialog
				open={cancelling}
				onOpenChange={setCancelling}
				title={t("admin.transfer.cancelTitle", { name: server.name })}
				description={t("admin.transfer.cancelBody", {
					node: transfer.old_node.name,
				})}
				confirmLabel={t("admin.transfer.cancel")}
				pending={cancel.isPending}
				onConfirm={() => cancel.mutateAsync({ path })}
			/>
		</div>
	);
}
