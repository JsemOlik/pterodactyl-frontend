import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createMyServerAllocationMutation,
	deleteMyServerAllocationMutation,
	listMyServerAllocationsOptions,
	listMyServerAllocationsQueryKey,
	updateMyServerAllocationMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer, MyServerAllocation } from "#/api/generated/types.gen";
import { SettingsSection } from "#/components/account/section";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { CopyButton } from "#/components/copy-button";
import { can } from "#/components/server/status";
import { useMyServer, useMyServerKey } from "#/components/server/use-server";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";

export const Route = createFileRoute("/_app/server/$server/network")({
	component: NetworkPage,
});

function NetworkPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const queryClient = useQueryClient();
	const serverKey = useMyServerKey();
	const path = { server: server.uuid };
	const { data: allocations } = useQuery(
		listMyServerAllocationsOptions({ path }),
	);
	const [removing, setRemoving] = useState<MyServerAllocation | null>(null);

	// The primary allocation is also part of the server; refetch both.
	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({
				queryKey: listMyServerAllocationsQueryKey({ path }),
			}),
			queryClient.invalidateQueries({ queryKey: serverKey }),
		]);
	const create = useMutation({
		...createMyServerAllocationMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.network.added"));
		},
	});
	const remove = useMutation({
		...deleteMyServerAllocationMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.network.removed"));
		},
	});

	const limit = server.feature_limits.allocations;
	const used = allocations?.length ?? 0;

	return (
		<SettingsSection
			title={t("server.network.title")}
			description={t("server.network.body")}
		>
			<div className="flex flex-col gap-4">
				{!allocations ? (
					<Skeleton className="h-24" />
				) : (
					<ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
						{allocations.map((allocation) => (
							<AllocationRow
								key={allocation.id}
								server={server}
								allocation={allocation}
								onChanged={refresh}
								onRemove={() => setRemoving(allocation)}
							/>
						))}
					</ul>
				)}
				<div className="flex flex-wrap items-center justify-between gap-3">
					<p className="text-xs text-fg-muted">
						{t("server.network.usage", { used, limit })}
					</p>
					{can(server, "allocation.create") ? (
						<Button
							variant="secondary"
							disabled={!allocations || used >= limit || create.isPending}
							onClick={() => create.mutate({ path })}
						>
							<Plus />
							{t("server.network.add")}
						</Button>
					) : null}
				</div>
			</div>

			<ConfirmDialog
				open={removing !== null}
				onOpenChange={(open) => !open && setRemoving(null)}
				title={t("server.network.removeTitle", {
					address: removing
						? `${removing.ip_alias ?? removing.ip}:${removing.port}`
						: "",
				})}
				description={t("server.network.removeBody")}
				confirmLabel={t("server.network.remove")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (removing) {
						await remove.mutateAsync({
							path: { ...path, allocation: removing.id },
						});
					}
				}}
			/>
		</SettingsSection>
	);
}

function AllocationRow({
	server,
	allocation,
	onChanged,
	onRemove,
}: {
	server: MyServer;
	allocation: MyServerAllocation;
	onChanged: () => Promise<unknown>;
	onRemove: () => void;
}) {
	const { t } = useTranslation();
	const update = useMutation(updateMyServerAllocationMutation());
	const [notes, setNotes] = useState(allocation.notes ?? "");
	const address = `${allocation.ip_alias ?? allocation.ip}:${allocation.port}`;
	const editable = can(server, "allocation.update");
	const path = { server: server.uuid, allocation: allocation.id };

	return (
		<li className="flex flex-col gap-2 px-3 py-2.5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span className="flex items-center gap-1">
					<code className="font-mono text-sm text-fg">{address}</code>
					<CopyButton value={address} iconOnly variant="ghost" size="icon-sm" />
				</span>
				<span className="flex items-center gap-2">
					{allocation.is_default ? (
						<Badge variant="accent">{t("server.network.primary")}</Badge>
					) : (
						<>
							{editable ? (
								<Button
									variant="ghost"
									size="sm"
									disabled={update.isPending}
									onClick={async () => {
										await update.mutateAsync({ path, body: { primary: true } });
										await onChanged();
										toast.success(t("server.network.madePrimary", { address }));
									}}
								>
									{t("server.network.makePrimary")}
								</Button>
							) : null}
							{can(server, "allocation.delete") ? (
								<Button variant="ghost" size="sm" onClick={onRemove}>
									{t("server.network.remove")}
								</Button>
							) : null}
						</>
					)}
				</span>
			</div>
			<Input
				aria-label={t("server.network.notesFor", { address })}
				placeholder={editable ? t("server.network.notesPlaceholder") : ""}
				value={notes}
				readOnly={!editable}
				maxLength={255}
				className="h-8 text-xs"
				onChange={(event) => setNotes(event.target.value)}
				onBlur={async () => {
					if (notes === (allocation.notes ?? "")) return;
					await update.mutateAsync({ path, body: { notes: notes || null } });
					await onChanged();
					toast.success(t("server.network.notesSaved"));
				}}
				onKeyDown={(event) => {
					if (event.key === "Enter") event.currentTarget.blur();
				}}
			/>
		</li>
	);
}
