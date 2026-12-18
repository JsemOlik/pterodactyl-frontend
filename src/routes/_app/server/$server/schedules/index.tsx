import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarClock, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	createMyServerScheduleMutation,
	listMyServerSchedulesOptions,
	listMyServerSchedulesQueryKey,
} from "#/api/generated/@tanstack/react-query.gen";
import type { Schedule } from "#/api/generated/types.gen";
import { ScheduleBadges } from "#/components/server/schedules/schedule-badges";
import { ScheduleDialog } from "#/components/server/schedules/schedule-dialog";
import { can } from "#/components/server/status";
import { useMyServer } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Button } from "#/components/ui/button";
import { DialogPresence } from "#/components/ui/dialog";
import { Skeleton } from "#/components/ui/skeleton";
import { toast } from "#/components/ui/toaster";
import { cronExpression } from "#/lib/cron";
import { formatDateTime, formatRelative } from "#/lib/format";

export const Route = createFileRoute("/_app/server/$server/schedules/")({
	component: SchedulesPage,
});

function SchedulesPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const {
		data: schedules,
		isError,
		error,
	} = useQuery({
		...listMyServerSchedulesOptions({ path }),
		refetchInterval: (query) =>
			query.state.data?.some((schedule) => schedule.is_processing)
				? 5_000
				: false,
	});
	const [creating, setCreating] = useState(false);
	const create = useMutation(createMyServerScheduleMutation());

	const createButton = can(server, "schedule.create") ? (
		<Button variant="primary" onClick={() => setCreating(true)}>
			<Plus />
			{t("server.schedules.create")}
		</Button>
	) : null;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.schedules.title")}
					</h2>
					<p className="text-sm text-fg-muted">{t("server.schedules.body")}</p>
				</div>
				{schedules && schedules.length > 0 ? createButton : null}
			</div>

			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !schedules ? (
				<Skeleton className="h-32" />
			) : schedules.length === 0 ? (
				<EmptyState
					icon={<CalendarClock />}
					title={t("server.schedules.emptyTitle")}
					action={createButton}
				>
					{t("server.schedules.emptyBody")}
				</EmptyState>
			) : (
				<ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
					{schedules.map((schedule) => (
						<ScheduleRow
							key={schedule.id}
							serverId={server.short_id}
							schedule={schedule}
						/>
					))}
				</ul>
			)}

			<DialogPresence value={creating}>
				{() => (
					<ScheduleDialog
						onClose={() => setCreating(false)}
						onSubmit={async (body) => {
							const schedule = await create.mutateAsync({ path, body });
							await queryClient.invalidateQueries({
								queryKey: listMyServerSchedulesQueryKey({ path }),
							});
							toast.success(t("server.schedules.created"));
							// Straight to it, since it has no tasks yet.
							await navigate({
								to: "/server/$server/schedules/$schedule",
								params: {
									server: server.short_id,
									schedule: String(schedule.id),
								},
							});
						}}
					/>
				)}
			</DialogPresence>
		</div>
	);
}

function ScheduleRow({
	serverId,
	schedule,
}: {
	serverId: string;
	schedule: Schedule;
}) {
	const { t } = useTranslation();

	return (
		<li>
			<Link
				to="/server/$server/schedules/$schedule"
				params={{ server: serverId, schedule: String(schedule.id) }}
				className="flex items-center gap-3 px-4 py-3 hover:bg-hover"
			>
				<span
					aria-hidden
					className="flex size-8 shrink-0 items-center justify-center rounded-md bg-active text-fg-muted [&_svg]:size-4"
				>
					<CalendarClock />
				</span>
				<div className="flex min-w-0 flex-1 flex-col">
					<span className="flex flex-wrap items-center gap-2">
						<span className="truncate text-sm font-medium text-fg">
							{schedule.name}
						</span>
						<ScheduleBadges schedule={schedule} />
					</span>
					<span className="flex flex-wrap gap-x-2 text-xs text-fg-muted">
						<code className="font-mono">{cronExpression(schedule.cron)}</code>
						<span>
							{t("server.schedules.taskCount", {
								count: schedule.tasks.length,
							})}
						</span>
						{schedule.next_run_at ? (
							<time
								dateTime={schedule.next_run_at}
								title={formatDateTime(schedule.next_run_at)}
							>
								{t("server.schedules.nextRun", {
									date: formatRelative(schedule.next_run_at),
								})}
							</time>
						) : null}
					</span>
				</div>
				<ChevronRight className="size-4 text-fg-subtle" />
			</Link>
		</li>
	);
}
