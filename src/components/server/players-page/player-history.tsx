import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ChevronDown, History } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerPlayerHistoryOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	PlayerHistory as HistoryData,
	MyServer,
	PlayerRecord,
} from "#/api/generated/types.gen";
import { EmptyState } from "#/components/shell/page";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Skeleton } from "#/components/ui/skeleton";
import { formatDateTime, formatRelative } from "#/lib/format";
import {
	formatPlaytime,
	type PlayerSort,
	sortPlayers,
	visitBars,
} from "#/lib/player-history";
import { cn } from "#/lib/utils";
import { RangePicker } from "../range-picker";
import { PlayerHead } from "./player-head";

const RANGES = ["day", "week", "month", "year"] as const;
type Range = (typeof RANGES)[number];
const SORTS = ["seconds", "last_seen"] as const;
/** Visits shown before "show more". */
const FIRST_VISITS = 10;

const axis: Record<Range, Intl.DateTimeFormatOptions> = {
	day: { weekday: "short", hour: "2-digit", minute: "2-digit" },
	week: { month: "short", day: "numeric" },
	month: { month: "short", day: "numeric" },
	year: { month: "short", year: "numeric" },
};

/** The columns of the wide layout. On a phone, the timeline goes below the rest. */
const columns =
	"grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(9rem,13rem)_minmax(0,1fr)_5rem_7rem_1rem]";

/** Who played, when and for how long. */
export function PlayerHistory({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const [range, setRange] = useState<Range>("week");
	const [sort, setSort] = useState<PlayerSort>("last_seen");
	const { data, error } = useQuery({
		...getMyServerPlayerHistoryOptions({
			path: { server: server.uuid },
			query: { range },
		}),
		refetchInterval: 60_000,
	});

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="text-sm text-fg-muted">
					{data && data.total > 0
						? t("server.players.history.total", { count: data.total })
						: t("server.players.history.body")}
				</p>
				<RangePicker ranges={RANGES} value={range} onChange={setRange} />
			</div>
			{error && !data ? (
				<p className="text-sm text-danger">{error.message}</p>
			) : !data ? (
				<Skeleton className="h-64" />
			) : data.players.length === 0 ? (
				<EmptyState
					icon={<History />}
					title={t("server.players.history.emptyTitle")}
				>
					{t("server.players.history.emptyBody")}
				</EmptyState>
			) : (
				<div className="rounded-lg border border-border bg-surface">
					<div
						className={cn(
							columns,
							"border-b border-border px-3.5 py-2 text-xs text-fg-muted",
						)}
					>
						<span>{t("server.players.name")}</span>
						<TimeAxis history={data} range={range} />
						{SORTS.map((key) => (
							<button
								key={key}
								type="button"
								aria-pressed={sort === key}
								onClick={() => setSort(key)}
								className={cn(
									"inline-flex w-fit cursor-pointer items-center gap-1 rounded-sm whitespace-nowrap outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring",
									sort === key && "text-fg",
								)}
							>
								{t(`server.players.history.${key}`)}
								<ArrowDown
									aria-hidden
									className={cn("size-3", sort !== key && "invisible")}
								/>
							</button>
						))}
					</div>
					<ul className="divide-y divide-border">
						{sortPlayers(data.players, sort).map((player) => (
							<Player key={player.name} player={player} history={data} />
						))}
					</ul>
				</div>
			)}
			{data && data.total > data.players.length ? (
				<p className="text-xs text-fg-subtle">
					{t("server.players.history.more", { count: data.players.length })}
				</p>
			) : null}
			<p className="text-xs text-fg-subtle">
				{t("server.players.history.note")}
			</p>
		</div>
	);
}

function TimeAxis({ history, range }: { history: HistoryData; range: Range }) {
	const from = Date.parse(history.from);
	const to = Date.parse(history.to);
	const format = new Intl.DateTimeFormat(undefined, axis[range]);
	return (
		<span
			aria-hidden
			className="hidden justify-between text-[11px] text-fg-subtle tabular-nums md:flex"
		>
			{[0, 0.5, 1].map((at) => (
				<span key={at}>{format.format(from + (to - from) * at)}</span>
			))}
		</span>
	);
}

function Player({
	player,
	history,
}: {
	player: PlayerRecord;
	history: HistoryData;
}) {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const [all, setAll] = useState(false);
	const visits = all ? player.visits : player.visits.slice(0, FIRST_VISITS);

	return (
		<li>
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className={cn(
					columns,
					"min-h-13 w-full cursor-pointer px-3.5 py-2 text-left text-sm outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
				)}
			>
				<span className="flex min-w-0 items-center gap-3">
					<PlayerHead name={player.name} />
					<span className="truncate font-medium text-fg">{player.name}</span>
				</span>
				<span
					aria-hidden
					className="relative order-last col-span-full h-3 overflow-hidden rounded-sm bg-active md:order-none md:col-span-1"
				>
					{visitBars(player.visits, history).map((bar) => (
						<span
							key={bar.left}
							className="absolute inset-y-0 min-w-0.5 rounded-xs bg-(--series-1)"
							style={{ left: `${bar.left}%`, width: `${bar.width}%` }}
						/>
					))}
				</span>
				<span className="whitespace-nowrap text-fg tabular-nums">
					{formatPlaytime(player.seconds)}
				</span>
				<span className="whitespace-nowrap text-fg-muted">
					{player.online ? (
						<Badge variant="success">{t("server.players.views.online")}</Badge>
					) : (
						<time
							dateTime={player.last_seen}
							title={formatDateTime(player.last_seen)}
						>
							{formatRelative(player.last_seen)}
						</time>
					)}
				</span>
				<ChevronDown
					aria-hidden
					className={cn(
						"hidden size-4 text-fg-subtle transition-transform md:block",
						open && "rotate-180",
					)}
				/>
			</button>
			{open ? (
				<div className="flex flex-col gap-2 px-3.5 pt-1 pb-3.5 text-sm md:pl-[3.375rem]">
					<p className="text-xs text-fg-muted">
						{t("server.players.history.visits", { count: player.visits_count })}
						{" · "}
						{t("server.players.history.first", {
							when: formatDateTime(player.first_seen),
						})}
					</p>
					<ul className="flex flex-col gap-1">
						{visits.map((visit) => (
							<li key={visit.from} className="flex gap-3">
								<time dateTime={visit.from} className="text-fg tabular-nums">
									{formatDateTime(visit.from)}
								</time>
								<span className="text-fg-muted tabular-nums">
									{formatPlaytime(
										(Date.parse(visit.to) - Date.parse(visit.from)) / 1000,
									)}
								</span>
							</li>
						))}
					</ul>
					{visits.length < player.visits.length ? (
						<Button
							size="sm"
							variant="ghost"
							className="w-fit"
							onClick={() => setAll(true)}
						>
							{t("server.players.history.showAll")}
						</Button>
					) : null}
				</div>
			) : null}
		</li>
	);
}
