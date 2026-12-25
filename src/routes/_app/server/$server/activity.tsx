import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, History, X } from "lucide-react";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { listMyServerActivityOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { ActivityResource } from "#/api/generated/types.gen";
import { Pagination } from "#/components/pagination";
import { useMyServer } from "#/components/server/use-server";
import { EmptyState } from "#/components/shell/page";
import { Button, buttonVariants } from "#/components/ui/button";
import { Card } from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { Tooltip } from "#/components/ui/tooltip";
import { formatDateTime, formatRelative } from "#/lib/format";
import { pageParam, textParam } from "#/lib/search";
import {
	activityValues,
	propertyText,
	serverEventKey,
} from "#/lib/server-activity";
import { cn } from "#/lib/utils";

const PER_PAGE = 25;

export const Route = createFileRoute("/_app/server/$server/activity")({
	validateSearch: (
		search: Record<string, unknown>,
	): { page?: number; event?: string } => ({
		page: pageParam(search.page),
		event: textParam(search.event),
	}),
	component: ActivityPage,
});

function ActivityPage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const { page = 1, event } = Route.useSearch();
	const { data, isPending, isError, error } = useQuery({
		...listMyServerActivityOptions({
			path: { server: server.uuid },
			query: { page, per_page: PER_PAGE, event },
		}),
		placeholderData: keepPreviousData,
	});
	const [open, setOpen] = useState<number | null>(null);

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h2 className="text-base font-semibold text-fg">
						{t("server.activity.title")}
					</h2>
					<p className="text-sm text-fg-muted">{t("server.activity.body")}</p>
				</div>
				{event ? (
					<Link
						to="."
						search={{}}
						className={buttonVariants({ variant: "secondary", size: "sm" })}
					>
						<span className="font-mono text-xs">{event}</span>
						<X />
						<span className="sr-only">{t("server.activity.clearFilter")}</span>
					</Link>
				) : null}
			</div>

			{isError ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : isPending ? (
				<Card className="flex flex-col gap-2 p-4">
					{Array.from({ length: 6 }, (_, index) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders.
						<Skeleton key={index} className="h-6" />
					))}
				</Card>
			) : data.total === 0 ? (
				<EmptyState
					icon={<History />}
					title={
						event
							? t("server.activity.noMatches")
							: t("server.activity.emptyTitle")
					}
				>
					{event ? null : t("server.activity.emptyBody")}
				</EmptyState>
			) : (
				<>
					<Card>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="w-8" />
									<TableHead>{t("server.activity.event")}</TableHead>
									<TableHead className="hidden md:table-cell">
										{t("server.activity.ip")}
									</TableHead>
									<TableHead className="text-right">
										{t("server.activity.when")}
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{data.data.map((entry) => (
									<Entry
										key={entry.id}
										entry={entry}
										open={open === entry.id}
										onToggle={() =>
											setOpen((current) =>
												current === entry.id ? null : entry.id,
											)
										}
									/>
								))}
							</TableBody>
						</Table>
					</Card>
					<Pagination page={data.current_page} lastPage={data.last_page} />
				</>
			)}
		</div>
	);
}

function Entry({
	entry,
	open,
	onToggle,
}: {
	entry: ActivityResource;
	open: boolean;
	onToggle: () => void;
}) {
	const { t } = useTranslation();
	const properties = Object.entries(entry.properties ?? {});
	const detailsId = `activity-${entry.id}`;

	return (
		<Fragment>
			<TableRow>
				<TableCell className="pr-0">
					<Button
						variant="ghost"
						size="icon-sm"
						aria-expanded={open}
						aria-controls={detailsId}
						aria-label={t("server.activity.details")}
						onClick={onToggle}
					>
						<ChevronRight
							className={cn("transition-transform", open && "rotate-90")}
						/>
					</Button>
				</TableCell>
				<TableCell>
					<div className="flex flex-col">
						<span className="text-sm text-fg">
							<span className="font-medium">
								{entry.actor?.username ?? t("server.activity.system")}
							</span>{" "}
							{typeof entry.properties?.impersonated_by === "string" ? (
								<span className="text-fg-muted">
									{t("server.activity.impersonatedBy", {
										admin: entry.properties.impersonated_by,
									})}{" "}
								</span>
							) : null}
							<EventSentence entry={entry} />
						</span>
					</div>
				</TableCell>
				<TableCell className="hidden font-mono text-xs text-fg-muted md:table-cell">
					{entry.ip}
				</TableCell>
				<TableCell className="text-right whitespace-nowrap text-fg-muted">
					<Tooltip content={formatDateTime(entry.created_at)}>
						<span>{formatRelative(entry.created_at)}</span>
					</Tooltip>
				</TableCell>
			</TableRow>
			{open ? (
				<TableRow id={detailsId} className="hover:bg-transparent">
					<TableCell />
					<TableCell colSpan={3} className="pt-0">
						<dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 rounded-md bg-surface-sunken p-3 text-xs">
							<dt className="text-fg-muted">
								{t("server.activity.eventName")}
							</dt>
							<dd className="font-mono break-all">{entry.event}</dd>
							<dt className="text-fg-muted md:hidden">
								{t("server.activity.ip")}
							</dt>
							<dd className="font-mono md:hidden">{entry.ip}</dd>
							{properties.map(([key, value]) => (
								<Fragment key={key}>
									<dt className="text-fg-muted">{key}</dt>
									<dd className="font-mono break-all whitespace-pre-wrap">
										{propertyText(value)}
									</dd>
								</Fragment>
							))}
						</dl>
						<Link
							to="."
							search={{ event: entry.event }}
							className="mt-2 inline-block text-xs text-accent hover:underline"
						>
							{t("server.activity.onlyThese")}
						</Link>
					</TableCell>
				</TableRow>
			) : null}
		</Fragment>
	);
}

/** What happened, falling back to the raw name for events this build doesn't know. */
function EventSentence({ entry }: { entry: ActivityResource }) {
	const { t } = useTranslation();
	const key = serverEventKey(entry.event);
	if (!key) return <span className="font-mono text-xs">{entry.event}</span>;
	return (
		<span>
			{t(`server.activity.events.${key}`, {
				...activityValues(entry.properties ?? {}),
				defaultValue: entry.event,
			})}
		</span>
	);
}
