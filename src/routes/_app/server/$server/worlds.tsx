import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	CircleAlert,
	Download,
	FileArchive,
	FileDown,
	Globe,
	Loader2,
	MoreHorizontal,
	PackageOpen,
	Play,
	Plus,
	RotateCcw,
	Trash2,
	Upload,
} from "lucide-react";
import type * as React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerFileDownload } from "#/api/generated";
import {
	createMyServerWorldMutation,
	deleteMyServerFilesMutation,
	deleteMyServerWorldMutation,
	exportMyServerWorldMutation,
	importMyServerWorldMutation,
	listMyServerWorldsOptions,
	listMyServerWorldsQueryKey,
	resetMyServerWorldMutation,
	switchMyServerWorldMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { WorldTask } from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { toastFileError } from "#/components/server/files/shared";
import { useServerSocket } from "#/components/server/socket";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { ImportWorldDialog } from "#/components/server/worlds/import-dialog";
import { WorldDialog } from "#/components/server/worlds/world-dialog";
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

export const Route = createFileRoute("/_app/server/$server/worlds")({
	component: WorldsPage,
});

type Dialog =
	| { kind: "create" }
	| { kind: "import"; archive?: string }
	| { kind: "reset"; world: string }
	| { kind: "delete"; world: string }
	| { kind: "deleteArchive"; file: string };

function WorldsPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { state } = useServerSocket();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const { data, error } = useQuery({
		...listMyServerWorldsOptions({ path }),
		refetchInterval: (query) =>
			query.state.data?.task?.state === "running" ? 3_000 : false,
	});
	const [dialog, setDialog] = useState<Dialog | null>(null);
	const [dismissed, setDismissed] = useState<string>();
	const refresh = () =>
		queryClient.invalidateQueries({
			queryKey: listMyServerWorldsQueryKey({ path }),
		});

	// The game makes and saves worlds as it starts and stops.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only when the state changes
	useEffect(() => {
		if (state === "offline" || state === "running") void refresh();
	}, [state]);

	const done = (message: string) => async () => {
		await refresh();
		toast.success(message);
	};
	const create = useMutation({
		...createMyServerWorldMutation(),
		onSuccess: done(t("server.worlds.created")),
	});
	const change = useMutation({
		...switchMyServerWorldMutation(),
		onError: toastFileError,
		onSuccess: (_, { body }) =>
			done(t("server.worlds.switched", { name: body.name }))(),
	});
	const reset = useMutation({
		...resetMyServerWorldMutation(),
		onSuccess: done(t("server.worlds.resetDone")),
	});
	const remove = useMutation({
		...deleteMyServerWorldMutation(),
		onError: toastFileError,
		onSuccess: (_, { body }) =>
			done(t("server.worlds.deleted", { name: body.name }))(),
	});
	const removeArchive = useMutation({
		...deleteMyServerFilesMutation(),
		onError: toastFileError,
		onSuccess: refresh,
	});
	const pack = useMutation({
		...exportMyServerWorldMutation(),
		onError: toastFileError,
		onSuccess: refresh,
	});
	const unpack = useMutation({
		...importMyServerWorldMutation(),
		onSuccess: refresh,
	});

	const download = async (file: string) => {
		const { data } = await getMyServerFileDownload({
			path,
			query: { file: `/${file}` },
			throwOnError: true,
		});
		window.location.assign(data.url);
	};

	if (!data) {
		return error ? (
			<p className="text-sm text-danger">{error.message}</p>
		) : (
			<Skeleton className="h-48" />
		);
	}

	const stopped = state ? state === "offline" : data.stopped;
	const task = data.task?.id === dismissed ? null : data.task;
	const working = data.task?.state === "running";
	const canCreate = can(server, "file.create") && can(server, "file.update");
	const canDelete = can(server, "file.delete");
	const canSwitch = can(server, "file.update");
	const locked = !stopped || working;
	const missing = !data.worlds.some((world) => world.active);
	const why = working
		? t("server.worlds.busy")
		: stopped
			? undefined
			: t("server.worlds.stopFirst");

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.worlds.title")}
					</h2>
					<p className="text-sm text-fg-muted">
						{stopped ? t("server.worlds.body") : t("server.worlds.stopFirst")}
					</p>
				</div>
				{canCreate ? (
					<div className="flex items-center gap-2">
						<Button
							disabled={working}
							onClick={() => setDialog({ kind: "import" })}
						>
							<Upload />
							{t("server.worlds.import")}
						</Button>
						<Button
							variant="primary"
							disabled={locked}
							title={why}
							onClick={() => setDialog({ kind: "create" })}
						>
							<Plus />
							{t("server.worlds.create")}
						</Button>
					</div>
				) : null}
			</div>

			{task ? (
				<TaskNotice
					task={task}
					onDownload={download}
					onDismiss={() => setDismissed(task.id)}
				/>
			) : null}

			<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
				{missing ? (
					<Row
						icon={<Globe />}
						title={data.active}
						badge={
							<Badge variant="success">{t("server.worlds.current")}</Badge>
						}
						detail={t("server.worlds.notMade")}
					/>
				) : null}
				{data.worlds.map((world) => (
					<Row
						key={world.name}
						icon={<Globe />}
						title={world.name}
						badge={
							world.active ? (
								<Badge variant="success">{t("server.worlds.current")}</Badge>
							) : null
						}
						detail={
							<time
								dateTime={world.saved_at}
								title={formatDateTime(world.saved_at)}
							>
								{t("server.worlds.saved", {
									when: formatRelative(world.saved_at),
								})}
							</time>
						}
						size={world.size}
					>
						{!world.active && canSwitch ? (
							<Button
								size="sm"
								disabled={locked || change.isPending}
								title={why}
								aria-label={t("server.worlds.switchTo", { name: world.name })}
								onClick={() =>
									change.mutate({ path, body: { name: world.name } })
								}
							>
								<Play />
								{t("server.worlds.switch")}
							</Button>
						) : null}
						{can(server, "file.archive") || canDelete ? (
							<Menu name={world.name}>
								{can(server, "file.archive") ? (
									<DropdownMenuItem
										disabled={working || pack.isPending}
										onClick={() =>
											pack.mutate({ path, body: { name: world.name } })
										}
									>
										<FileDown />
										{t("server.worlds.export")}
									</DropdownMenuItem>
								) : null}
								{can(server, "file.archive") && canDelete ? (
									<DropdownMenuSeparator />
								) : null}
								{canDelete && world.active && canSwitch ? (
									<DropdownMenuItem
										variant="danger"
										disabled={locked}
										onClick={() =>
											setDialog({ kind: "reset", world: world.name })
										}
									>
										<RotateCcw />
										{t("server.worlds.reset")}
									</DropdownMenuItem>
								) : null}
								{canDelete && !world.active ? (
									<DropdownMenuItem
										variant="danger"
										disabled={locked}
										onClick={() =>
											setDialog({ kind: "delete", world: world.name })
										}
									>
										<Trash2 />
										{t("server.worlds.delete")}
									</DropdownMenuItem>
								) : null}
							</Menu>
						) : null}
					</Row>
				))}
			</ul>

			{data.archives.length > 0 ? (
				<section className="flex flex-col gap-2.5 pt-2">
					<div>
						<h3 className="text-sm font-semibold text-fg">
							{t("server.worlds.archives")}
						</h3>
						<p className="text-sm text-fg-muted">
							{t("server.worlds.archivesBody")}
						</p>
					</div>
					<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
						{data.archives.map((archive) => (
							<Row
								key={archive.file}
								icon={<FileArchive />}
								title={archive.file}
								detail={
									<time
										dateTime={archive.modified}
										title={formatDateTime(archive.modified)}
									>
										{formatRelative(archive.modified)}
									</time>
								}
								size={archive.size}
							>
								<Menu name={archive.file}>
									{can(server, "file.read-content") ? (
										<DropdownMenuItem onClick={() => download(archive.file)}>
											<Download />
											{t("server.worlds.download")}
										</DropdownMenuItem>
									) : null}
									{canCreate ? (
										<DropdownMenuItem
											disabled={working}
											onClick={() =>
												setDialog({ kind: "import", archive: archive.file })
											}
										>
											<PackageOpen />
											{t("server.worlds.importThis")}
										</DropdownMenuItem>
									) : null}
									{canDelete ? (
										<DropdownMenuItem
											variant="danger"
											disabled={working}
											onClick={() =>
												setDialog({ kind: "deleteArchive", file: archive.file })
											}
										>
											<Trash2 />
											{t("server.worlds.delete")}
										</DropdownMenuItem>
									) : null}
								</Menu>
							</Row>
						))}
					</ul>
				</section>
			) : null}

			<DialogPresence value={dialog?.kind === "create" ? dialog : null}>
				{() => (
					<WorldDialog
						onClose={() => setDialog(null)}
						onSubmit={({ name, seed }) =>
							create.mutateAsync({ path, body: { name, seed } })
						}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "reset" ? dialog : null}>
				{({ world }) => (
					<WorldDialog
						world={world}
						onClose={() => setDialog(null)}
						onSubmit={({ seed, keepSettings }) =>
							reset.mutateAsync({
								path,
								body: { name: world, seed, keep_settings: keepSettings },
							})
						}
					/>
				)}
			</DialogPresence>
			<DialogPresence value={dialog?.kind === "import" ? dialog : null}>
				{({ archive }) => (
					<ImportWorldDialog
						server={server.uuid}
						archive={archive}
						taken={[data.active, ...data.worlds.map((world) => world.name)]}
						canDelete={canDelete}
						onClose={() => setDialog(null)}
						onImport={(body) => unpack.mutateAsync({ path, body })}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={dialog?.kind === "delete"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.worlds.deleteTitle", {
					name: dialog?.kind === "delete" ? dialog.world : "",
				})}
				description={t("server.worlds.deleteBody")}
				confirmLabel={t("server.worlds.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "delete") {
						await remove.mutateAsync({ path, body: { name: dialog.world } });
					}
				}}
			/>
			<ConfirmDialog
				open={dialog?.kind === "deleteArchive"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.worlds.deleteTitle", {
					name: dialog?.kind === "deleteArchive" ? dialog.file : "",
				})}
				description={t("server.worlds.deleteArchiveBody")}
				confirmLabel={t("server.worlds.delete")}
				pending={removeArchive.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "deleteArchive") {
						await removeArchive.mutateAsync({
							path,
							body: { root: "/", files: [dialog.file] },
						});
					}
				}}
			/>
		</div>
	);
}

function Row({
	icon,
	title,
	badge,
	detail,
	size,
	children,
}: {
	icon: React.ReactNode;
	title: string;
	badge?: React.ReactNode;
	detail: React.ReactNode;
	size?: number | null;
	children?: React.ReactNode;
}) {
	return (
		<li className="flex items-center gap-3 px-4 py-3">
			<span
				aria-hidden
				className="flex size-8 shrink-0 items-center justify-center rounded-md bg-active text-fg-muted [&_svg]:size-4"
			>
				{icon}
			</span>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="flex items-center gap-2">
					<span className="truncate text-sm font-medium text-fg">{title}</span>
					{badge}
				</span>
				<span className="text-xs text-fg-muted">
					{detail}
					{typeof size === "number" ? (
						<span className="sm:hidden"> · {formatBytes(size)}</span>
					) : null}
				</span>
			</div>
			{typeof size === "number" ? (
				<span className="hidden text-sm text-fg-muted tabular-nums sm:block">
					{formatBytes(size)}
				</span>
			) : null}
			{children}
		</li>
	);
}

function Menu({ name, children }: { name: string; children: React.ReactNode }) {
	const { t } = useTranslation();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("server.worlds.actionsFor", { name })}
					/>
				}
			>
				<MoreHorizontal />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">{children}</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** How the import or download that was last started is going. */
function TaskNotice({
	task,
	onDownload,
	onDismiss,
}: {
	task: WorldTask;
	onDownload: (file: string) => void;
	onDismiss: () => void;
}) {
	const { t } = useTranslation();
	const { kind, state, world: name, file, error } = task;
	return (
		<div
			aria-live="polite"
			className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3"
		>
			{state === "running" ? (
				<Loader2 className="size-4 shrink-0 animate-spin text-fg-muted" />
			) : state === "failed" ? (
				<CircleAlert className="size-4 shrink-0 text-danger" />
			) : (
				<Globe className="size-4 shrink-0 text-success-soft-fg" />
			)}
			<div className="min-w-0 flex-1">
				<p className="text-sm text-fg">
					{t(`server.worlds.task.${kind}.${state}`, { name })}
				</p>
				{state === "running" ? (
					<p className="text-xs text-fg-muted">
						{t("server.worlds.task.hint")}
					</p>
				) : error ? (
					<p className="text-xs text-danger">{error}</p>
				) : null}
			</div>
			{state === "done" && file ? (
				<Button size="sm" variant="primary" onClick={() => onDownload(file)}>
					<Download />
					{t("server.worlds.download")}
				</Button>
			) : null}
			{state !== "running" ? (
				<Button size="sm" variant="ghost" onClick={onDismiss}>
					{t("server.worlds.dismiss")}
				</Button>
			) : null}
		</div>
	);
}
