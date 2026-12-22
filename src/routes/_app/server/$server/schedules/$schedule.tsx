import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowUp,
	ChevronLeft,
	Clock,
	ListPlus,
	MoreHorizontal,
	Pencil,
	Play,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isApiError } from "#/api/client";
import {
	createMyServerScheduleTaskMutation,
	deleteMyServerScheduleMutation,
	deleteMyServerScheduleTaskMutation,
	getMyServerScheduleOptions,
	getMyServerScheduleQueryKey,
	listMyServerSchedulesQueryKey,
	runMyServerScheduleMutation,
	updateMyServerScheduleMutation,
	updateMyServerScheduleTaskMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type {
	MyServer,
	Schedule,
	ScheduleTask,
} from "#/api/generated/types.gen";
import { ConfirmDialog } from "#/components/confirm-dialog";
import { ScheduleBadges } from "#/components/server/schedules/schedule-badges";
import { ScheduleDialog } from "#/components/server/schedules/schedule-dialog";
import { TaskDialog } from "#/components/server/schedules/task-dialog";
import {
	allowedActions,
	canManageTask,
	formatOffset,
} from "#/components/server/schedules/tasks";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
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
import { cronExpression } from "#/lib/cron";
import { formatDateTime, formatRelative } from "#/lib/format";

export const Route = createFileRoute(
	"/_app/server/$server/schedules/$schedule",
)({ component: SchedulePage });

type Dialog =
	| { kind: "edit" }
	| { kind: "delete" }
	| { kind: "add-task" }
	| { kind: "edit-task"; task: ScheduleTask }
	| { kind: "delete-task"; task: ScheduleTask };

function SchedulePage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { schedule: id } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const path = { server: server.uuid, schedule: Number(id) };
	const key = getMyServerScheduleQueryKey({ path });
	const query = useQuery({
		...getMyServerScheduleOptions({ path }),
		// Follow a run as its tasks go by.
		refetchInterval: (query) =>
			query.state.data?.is_processing ? 3_000 : false,
	});
	const [dialog, setDialog] = useState<Dialog | null>(null);

	const listKey = listMyServerSchedulesQueryKey({
		path: { server: server.uuid },
	});
	/** Shows the schedule the panel sent back, and has the list catch up. */
	const show = async (schedule: Schedule) => {
		queryClient.setQueryData(key, schedule);
		await queryClient.invalidateQueries({ queryKey: listKey });
	};
	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: key }),
			queryClient.invalidateQueries({ queryKey: listKey }),
		]);

	const update = useMutation(updateMyServerScheduleMutation());
	const remove = useMutation(deleteMyServerScheduleMutation());
	const run = useMutation({
		...runMyServerScheduleMutation(),
		onSuccess: async () => {
			await refresh();
			toast.success(t("server.schedules.runStarted"));
		},
	});
	const addTask = useMutation(createMyServerScheduleTaskMutation());
	const updateTask = useMutation(updateMyServerScheduleTaskMutation());
	const removeTask = useMutation(deleteMyServerScheduleTaskMutation());

	if (query.isPending) {
		return (
			<div className="flex flex-col gap-4">
				<BackToSchedules server={server} />
				<Skeleton className="h-10 w-72" />
				<Skeleton className="h-48" />
			</div>
		);
	}
	if (query.isError) {
		return (
			<div className="flex flex-col gap-4">
				<BackToSchedules server={server} />
				<p className="text-sm text-danger">
					{isApiError(query.error) && query.error.status === 404
						? t("server.schedules.notFound")
						: query.error.message}
				</p>
			</div>
		);
	}

	const schedule = query.data;
	const tasks = schedule.tasks;
	const canUpdate = can(server, "schedule.update");
	const canAdd = canUpdate && allowedActions(server).length > 0;
	const move = (task: ScheduleTask, by: number) =>
		updateTask
			.mutateAsync({
				path: { ...path, task: task.id },
				body: {
					action: task.action,
					payload: task.payload,
					time_offset: task.time_offset,
					continue_on_failure: task.continue_on_failure,
					keep: task.keep,
					sequence_id: task.sequence_id + by,
				},
			})
			.then(show);

	const addButton = canAdd ? (
		<Button onClick={() => setDialog({ kind: "add-task" })}>
			<ListPlus />
			{t("server.schedules.addTask")}
		</Button>
	) : null;

	return (
		<div className="flex flex-col gap-4">
			<BackToSchedules server={server} />
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1">
					<span className="flex flex-wrap items-center gap-2">
						<h2 className="truncate text-base font-semibold text-fg">
							{schedule.name}
						</h2>
						<ScheduleBadges schedule={schedule} />
					</span>
					<p className="text-sm text-fg-muted">
						<code className="font-mono">{cronExpression(schedule.cron)}</code>{" "}
						{t("server.schedules.utc")}
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					{canUpdate ? (
						<Button
							variant="primary"
							disabled={
								schedule.is_processing || tasks.length === 0 || run.isPending
							}
							title={
								tasks.length === 0
									? t("server.schedules.runNeedsTasks")
									: undefined
							}
							onClick={() => run.mutate({ path })}
						>
							<Play />
							{t("server.schedules.runNow")}
						</Button>
					) : null}
					{canUpdate ? (
						<Button onClick={() => setDialog({ kind: "edit" })}>
							<Pencil />
							{t("server.schedules.edit")}
						</Button>
					) : null}
					{can(server, "schedule.delete") ? (
						<Button
							variant="ghost"
							aria-label={t("server.schedules.delete")}
							onClick={() => setDialog({ kind: "delete" })}
						>
							<Trash2 />
						</Button>
					) : null}
				</div>
			</div>

			<dl className="grid gap-3 rounded-lg border border-border bg-surface p-4 text-sm sm:grid-cols-2">
				<When
					label={t("server.schedules.nextRunLabel")}
					value={schedule.next_run_at}
					empty={t("server.schedules.notScheduled")}
				/>
				<When
					label={t("server.schedules.lastRunLabel")}
					value={schedule.last_run_at}
					empty={t("server.schedules.neverRun")}
				/>
			</dl>

			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h3 className="text-sm font-semibold text-fg">
						{t("server.schedules.tasks")}
					</h3>
					<p className="text-sm text-fg-muted">
						{t("server.schedules.tasksBody")}
					</p>
				</div>
				{tasks.length > 0 ? addButton : null}
			</div>

			{tasks.length === 0 ? (
				<EmptyState
					icon={<ListPlus />}
					title={t("server.schedules.noTasksTitle")}
					action={addButton}
				>
					{t("server.schedules.noTasksBody")}
				</EmptyState>
			) : (
				<ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
					{tasks.map((task, index) => (
						<TaskRow
							key={task.id}
							task={task}
							first={index === 0}
							last={index === tasks.length - 1}
							editable={canManageTask(server, task)}
							onEdit={() => setDialog({ kind: "edit-task", task })}
							onMove={(by) => move(task, by)}
							onDelete={() => setDialog({ kind: "delete-task", task })}
						/>
					))}
				</ol>
			)}

			<DialogPresence value={dialog?.kind === "edit" ? dialog : null}>
				{() => (
					<ScheduleDialog
						schedule={schedule}
						onClose={() => setDialog(null)}
						onSubmit={async (body) => {
							await show(await update.mutateAsync({ path, body }));
							toast.success(t("server.schedules.saved"));
						}}
					/>
				)}
			</DialogPresence>
			<DialogPresence
				value={
					dialog?.kind === "add-task" || dialog?.kind === "edit-task"
						? dialog
						: null
				}
			>
				{(dialog) => (
					<TaskDialog
						server={server}
						task={dialog.kind === "edit-task" ? dialog.task : undefined}
						first={
							dialog.kind === "edit-task"
								? dialog.task.sequence_id === 1
								: tasks.length === 0
						}
						onClose={() => setDialog(null)}
						onSubmit={async (body) => {
							if (dialog.kind === "edit-task") {
								await show(
									await updateTask.mutateAsync({
										path: { ...path, task: dialog.task.id },
										body,
									}),
								);
							} else {
								await show(await addTask.mutateAsync({ path, body }));
							}
						}}
					/>
				)}
			</DialogPresence>
			<ConfirmDialog
				open={dialog?.kind === "delete"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.schedules.deleteTitle", { name: schedule.name })}
				description={t("server.schedules.deleteBody")}
				confirmLabel={t("server.schedules.delete")}
				pending={remove.isPending}
				onConfirm={async () => {
					await remove.mutateAsync({ path });
					queryClient.removeQueries({ queryKey: key });
					await queryClient.invalidateQueries({ queryKey: listKey });
					toast.success(t("server.schedules.deleted"));
					await navigate({
						to: "/server/$server/schedules",
						params: { server: server.short_id },
					});
				}}
			/>
			<ConfirmDialog
				open={dialog?.kind === "delete-task"}
				onOpenChange={(open) => !open && setDialog(null)}
				title={t("server.schedules.deleteTaskTitle")}
				description={t("server.schedules.deleteTaskBody")}
				confirmLabel={t("server.schedules.deleteTask")}
				pending={removeTask.isPending}
				onConfirm={async () => {
					if (dialog?.kind === "delete-task") {
						await removeTask.mutateAsync({
							path: { ...path, task: dialog.task.id },
						});
						await refresh();
					}
				}}
			/>
		</div>
	);
}

function When({
	label,
	value,
	empty,
}: {
	label: string;
	value?: string | null;
	empty: string;
}) {
	return (
		<div className="flex flex-col gap-0.5">
			<dt className="text-xs text-fg-muted">{label}</dt>
			<dd className="text-fg">
				{value ? (
					<time dateTime={value} title={formatDateTime(value)}>
						{formatDateTime(value)}{" "}
						<span className="text-fg-muted">({formatRelative(value)})</span>
					</time>
				) : (
					<span className="text-fg-muted">{empty}</span>
				)}
			</dd>
		</div>
	);
}

function TaskRow({
	task,
	first,
	last,
	editable,
	onEdit,
	onMove,
	onDelete,
}: {
	task: ScheduleTask;
	first: boolean;
	last: boolean;
	editable: boolean;
	onEdit: () => void;
	onMove: (by: number) => void;
	onDelete: () => void;
}) {
	const { t } = useTranslation();
	const what =
		task.action === "command"
			? task.payload
			: task.action === "power"
				? t(`server.schedules.signals.${task.payload as "start"}`)
				: task.payload
					? t("server.schedules.backupLeavingOut", {
							patterns: task.payload.split("\n").join(", "),
						})
					: t("server.schedules.backupEverything");

	return (
		<li className="flex items-center gap-3 px-4 py-3">
			<span
				aria-hidden
				className="flex size-7 shrink-0 items-center justify-center rounded-full bg-active text-xs font-medium text-fg-muted tabular-nums"
			>
				{task.sequence_id}
			</span>
			<div className="flex min-w-0 flex-1 flex-col">
				<span className="flex flex-wrap items-center gap-2">
					<span className="text-sm font-medium text-fg">
						{t(`server.schedules.actions.${task.action}`)}
					</span>
					{task.is_queued ? (
						<Badge variant="accent">{t("server.schedules.queued")}</Badge>
					) : null}
					{task.keep ? (
						<Badge variant="outline">
							{t("server.schedules.keeps", { count: task.keep })}
						</Badge>
					) : null}
					{task.continue_on_failure ? (
						<Badge variant="outline">
							{t("server.schedules.continuesOnFailure")}
						</Badge>
					) : null}
				</span>
				<span
					className={
						task.action === "command"
							? "truncate font-mono text-xs text-fg-muted"
							: "truncate text-xs text-fg-muted"
					}
				>
					{what}
				</span>
			</div>
			{task.time_offset > 0 ? (
				<span
					className="flex items-center gap-1 text-xs text-fg-muted tabular-nums"
					title={
						first
							? t("server.schedules.waitsFirst")
							: t("server.schedules.waits")
					}
				>
					<Clock className="size-3.5" />
					{formatOffset(task.time_offset)}
				</span>
			) : null}
			{editable ? (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("server.schedules.taskActions", {
									number: task.sequence_id,
								})}
							/>
						}
					>
						<MoreHorizontal />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="min-w-40">
						<DropdownMenuItem onClick={onEdit}>
							<Pencil />
							{t("server.schedules.edit")}
						</DropdownMenuItem>
						{first ? null : (
							<DropdownMenuItem onClick={() => onMove(-1)}>
								<ArrowUp />
								{t("server.schedules.moveUp")}
							</DropdownMenuItem>
						)}
						{last ? null : (
							<DropdownMenuItem onClick={() => onMove(1)}>
								<ArrowDown />
								{t("server.schedules.moveDown")}
							</DropdownMenuItem>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem
							onClick={onDelete}
							className="text-danger data-highlighted:text-danger [&_svg]:text-danger"
						>
							<Trash2 />
							{t("server.schedules.deleteTask")}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			) : (
				<span className="size-7" />
			)}
		</li>
	);
}

function BackToSchedules({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	return (
		<Link
			to="/server/$server/schedules"
			params={{ server: server.short_id }}
			className="flex w-fit items-center gap-1 text-sm text-fg-muted hover:text-fg"
		>
			<ChevronLeft className="size-4" />
			{t("server.schedules.back")}
		</Link>
	);
}
