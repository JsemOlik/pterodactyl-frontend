import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { History } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listAccountActivityOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { ActivityResource } from "#/api/generated/types.gen";
import { EmptyState, Page, PageHeader } from "#/components/shell/page";
import { buttonVariants } from "#/components/ui/button";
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
import { eventKey } from "#/lib/activity";
import { formatDateTime, formatRelative } from "#/lib/format";

const PER_PAGE = 25;

export const Route = createFileRoute("/_app/account/activity")({
	validateSearch: (search: Record<string, unknown>): { page?: number } => {
		const page = Number(search.page);
		return Number.isInteger(page) && page > 1 ? { page } : {};
	},
	component: ActivityPage,
});

function ActivityPage() {
	const { t } = useTranslation();
	const { page = 1 } = Route.useSearch();
	const { data, isPending } = useQuery({
		...listAccountActivityOptions({ query: { page, per_page: PER_PAGE } }),
		placeholderData: keepPreviousData,
	});

	return (
		<Page className="max-w-5xl 2xl:max-w-6xl">
			<PageHeader
				title={t("account.activity.title")}
				description={t("account.activity.description")}
			/>
			{isPending ? (
				<Card className="flex flex-col gap-2 p-4">
					{Array.from({ length: 6 }, (_, index) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders.
						<Skeleton key={index} className="h-6" />
					))}
				</Card>
			) : !data || data.total === 0 ? (
				<EmptyState icon={<History />} title={t("account.activity.emptyTitle")}>
					{t("account.activity.emptyBody")}
				</EmptyState>
			) : (
				<>
					<Card>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>{t("account.activity.event")}</TableHead>
									<TableHead>{t("account.activity.ip")}</TableHead>
									<TableHead className="text-right">
										{t("account.activity.when")}
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{data.data.map((entry) => (
									<TableRow key={entry.id}>
										<TableCell>
											<EventDescription entry={entry} />
										</TableCell>
										<TableCell className="font-mono text-xs text-fg-muted">
											{entry.ip}
										</TableCell>
										<TableCell className="text-right text-fg-muted">
											<Tooltip content={formatDateTime(entry.created_at)}>
												<span>{formatRelative(entry.created_at)}</span>
											</Tooltip>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</Card>
					{data.last_page > 1 ? (
						<nav className="flex items-center justify-between text-sm text-fg-muted">
							<span>
								{t("account.activity.pageOf", {
									page: data.current_page,
									last: data.last_page,
								})}
							</span>
							<div className="flex gap-2">
								<Link
									to="."
									search={{ page: page > 2 ? page - 1 : undefined }}
									disabled={page <= 1}
									className={buttonVariants({
										variant: "secondary",
										size: "sm",
									})}
								>
									{t("account.activity.previous")}
								</Link>
								<Link
									to="."
									search={{ page: page + 1 }}
									disabled={page >= data.last_page}
									className={buttonVariants({
										variant: "secondary",
										size: "sm",
									})}
								>
									{t("account.activity.next")}
								</Link>
							</div>
						</nav>
					) : null}
				</>
			)}
		</Page>
	);
}

/** A sentence for the event, falling back to its raw name for ones this build doesn't know yet. */
function EventDescription({ entry }: { entry: ActivityResource }) {
	const { t } = useTranslation();
	const key = eventKey(entry.event);
	if (!key) return <span className="font-mono text-xs">{entry.event}</span>;

	const properties = (entry.properties ?? {}) as Record<string, string>;
	return (
		<span>
			{t(`account.activity.events.${key}` as const, {
				...properties,
				admin: entry.actor?.username ?? "",
				defaultValue: entry.event,
			})}
		</span>
	);
}
