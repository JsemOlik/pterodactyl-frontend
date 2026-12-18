import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	Archive,
	ArchiveRestore,
	Download,
	Loader2,
	Lock,
	LockOpen,
	MoreHorizontal,
	Plus,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerBackupDownload } from "#/api/generated";
import {
	createMyServerBackupMutation,
	deleteMyServerBackupMutation,
	listMyServerBackupsOptions,
	listMyServerBackupsQueryKey,
	lockMyServerBackupMutation,
	restoreMyServerBackupMutation,
	unlockMyServerBackupMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { Backup } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { CreateBackupDialog } from "#/components/server/backups/create-dialog";
import { RestoreBackupDialog } from "#/components/server/backups/restore-dialog";
import { can } from "#/components/server/status";
import { useMyServer, useMyServerKey } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { formatDateTime, formatRelative } from "#/lib/format";
import { formatBytes } from "#/lib/units";

export const Route = createFileRoute("/_app/server/$server/backups")({
	component: BackupsPage,
});

type Dialog =
	| { kind: "create" }
	| { kind: "restore"; backup: Backup }
	| { kind: "delete"; backup: Backup };

function BackupsPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const serverKey = useMyServerKey();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const listKey = listMyServerBackupsQueryKey({ path });
	const {
		data: backups,
		isError,
		error,
	} = useQuery({
		...listMyServerBackupsOptions({ path }),
		// The console socket says when a backup finishes; this covers a socket
		// that isn't connected.
		refetchInterval: (query) =>
			query.state.data?.some((backup) => backup.state === "pending")
				? 10_000
				: false,
	});
	const [dialog, setDialog] = useState<Dialog | null>(null);
	const refresh = () => queryClient.invalidateQueries({ queryKey: listKey });

	const create = useMutation({
		...createMyServerBackupMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.backups.started"));
		},
	});
	const remove = useMutation({
		...deleteMyServerBackupMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.backups.deleted"));
		},
	});
	const lock = useMutation({
		...lockMyServerBackupMutation(),
		onSuccess: refresh,
	});
	const unlock = useMutation({
		...unlockMyServerBackupMutation(),
		onSuccess: refresh,
	});
	const restore = useMutation({
		...restoreMyServerBackupMutation(),
		onSuccess: async () => {
			// The server is now restoring, which the layout shows.
			await queryClient.invalidateQueries({ queryKey: serverKey });
			toast.success(t("server.backups.restoreStarted"));
		},
	});

	const limit = server.feature_limits.backups;
	const used = backups?.filter((backup) => backup.state !== "failed").length;
	const full = used !== undefined && used >= limit;
	const createButton =
		can(server, "backup.create") && limit > 0 ? (
			<Button
				variant="primary"
				disabled={full}
				title={full ? t("server.backups.atLimit") : undefined}
				onClick={() => setDialog({ kind: "create" })}
			>
				<Plus />
				{t("server.backups.create")}
			</Button>
		) : null;

	const download = async (backup: Backup) => {
		const { data } = await getMyServerBackupDownload({
			path: { ...path, backup: backup.uuid },
			throwOnError: true,
		});
		window.location.assign(data.url);
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.backups.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{t("server.backups.body")}
						{limit > 0 && used !== undefined ? (
							<> {t("server.backups.usage", { used, limit })}</>
						) : null}
					</p>
				</div>
				{backups && backups.length > 0 ? createButton : null}
			</div>

			{full && backups && backups.length > 0 && can(server, "backup.create") ? (
				<p className="text-sm text-fg-muted">{t("server.backups.atLimit")}</p>
			) : null}

			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !backups ? (
				<Skeleton className="h-32" />
			) : backups.length === 0 ? (
				<EmptyState
					icon={<Archive />}
					title={t("server.backups.emptyTitle")}
					action={createButton}
				>
					{limit > 0
						? t("server.backups.emptyBody")
						: t("server.backups.noBackups")}
				</EmptyState>
			) : (
				<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
					{backups.map((backup) => (
						<BackupRow
							key={backup.uuid}
							backup={backup}
							canDownload={can(server, "backup.download")}
							canRestore={can(server, "backup.restore")}
							canDelete={can(server, "backup.delete")}
							onDownload={() => download(backup)}
							onRestore={() => setDialog({ kind: "restore", backup })}
							onLock={() =>
								(backup.is_locked ? unlock : lock).mutate({
									path: { ...path, backup: backup.uuid },
								})
							}
							onDelete={() => setDialog({ kind: "delete", backup })}
						/>
					))}
				</ul>
			)}

			<DialogPresence value={dialog?.kind === "create" ? dialog : null}>
				{() => (
					<CreateBackupDialog
						onClose={() => setDialog(null)}
						onSubmit={(body) => create.mutateAsync({ path, body })}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "restore" ? dialog : null}>
				{(dialog) => (
					<RestoreBackupDialog
						backup={dialog.backup}
						onClose={() => setDialog(null)}
						onRestore={(truncate) =>
							restore.mutateAsync({
								path: { ...path, backup: dialog.backup.uuid },
								body: { truncate },
							})
						}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={dialog?.kind === "delete"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.backups.deleteTitle", {
					name: dialog?.kind === "delete" ? dialog.backup.name : "",
				})}
				description={t("server.backups.deleteBody")}
				confirmLabel={t("server.backups.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "delete") {
						await remove.mutateAsync({
							path: { ...path, backup: dialog.backup.uuid },
						});
					}
				}}
			/>
		</div>
	);
}

function BackupRow({
	backup,
	canDownload,
	canRestore,
	canDelete,
	onDownload,
	onRestore,
	onLock,
	onDelete,
}: {
	backup: Backup;
	canDownload: boolean;
	canRestore: boolean;
	canDelete: boolean;
	onDownload: () => void;
	onRestore: () => void;
	onLock: () => void;
	onDelete: () => void;
}) {
	const { t } = useTranslation();
	const complete = backup.state === "complete";
	const locked = backup.is_locked && complete;
	const actions = canDelete || (complete && (canDownload || canRestore));

	return (
		<li className="flex items-center gap-3 px-4 py-3">
			<span
				aria-hidden
				className="flex size-8 shrink-0 items-center justify-center rounded-md bg-active text-fg-muted [&_svg]:size-4"
			>
				{backup.state === "pending" ? (
					<Loader2 className="animate-spin" />
				) : (
					<Archive />
				)}
			</span>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="flex flex-wrap items-center gap-2">
					<span className="truncate text-sm font-medium text-fg">
						{backup.name}
					</span>
					{backup.state === "pending" ? (
						<Badge variant="accent">{t("server.backups.pending")}</Badge>
					) : null}
					{backup.state === "failed" ? (
						<Badge variant="danger">{t("server.backups.failed")}</Badge>
					) : null}
					{backup.is_locked ? (
						<Badge variant="outline">
							<Lock className="size-3" />
							{t("server.backups.locked")}
						</Badge>
					) : null}
				</span>
				<span className="flex flex-wrap gap-x-2 text-xs text-fg-muted">
					<time
						dateTime={backup.created_at}
						title={formatDateTime(backup.created_at)}
					>
						{t("server.backups.created", {
							date: formatRelative(backup.created_at),
						})}
					</time>
					{backup.ignored_files.length > 0 ? (
						<span title={backup.ignored_files.join("\n")}>
							{t("server.backups.ignoredCount", {
								count: backup.ignored_files.length,
							})}
						</span>
					) : null}
					{backup.checksum ? (
						<code className="hidden truncate font-mono md:inline">
							{backup.checksum.slice(0, 17)}
						</code>
					) : null}
				</span>
			</div>
			{complete ? (
				<span className="hidden text-sm text-fg-muted tabular-nums sm:block">
					{formatBytes(backup.bytes)}
				</span>
			) : null}
			{actions ? (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("server.backups.actionsFor", {
									name: backup.name,
								})}
							/>
						}
					>
						<MoreHorizontal />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="min-w-44">
						{complete && canDownload ? (
							<DropdownMenuItem onClick={onDownload}>
								<Download />
								{t("server.backups.download")}
							</DropdownMenuItem>
						) : null}
						{complete && canRestore ? (
							<DropdownMenuItem onClick={onRestore}>
								<ArchiveRestore />
								{t("server.backups.restore")}
							</DropdownMenuItem>
						) : null}
						{backup.state !== "failed" && canDelete ? (
							<DropdownMenuItem onClick={onLock}>
								{backup.is_locked ? <LockOpen /> : <Lock />}
								{backup.is_locked
									? t("server.backups.unlock")
									: t("server.backups.lock")}
							</DropdownMenuItem>
						) : null}
						{canDelete ? (
							<>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									disabled={locked}
									onClick={onDelete}
									className="text-danger data-highlighted:text-danger [&_svg]:text-danger"
								>
									<Trash2 />
									{t("server.backups.delete")}
								</DropdownMenuItem>
							</>
						) : null}
					</DropdownMenuContent>
				</DropdownMenu>
			) : (
				<span className="size-7" />
			)}
		</li>
	);
}
