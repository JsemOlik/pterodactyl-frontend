import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerStatsOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer, StatsHistory } from "#/api/generated/types.gen";
import {
	average,
	historyPoints,
	type StatsRange,
	timeLabels,
} from "#/lib/resource-history";
import {
	HISTORY_LENGTH,
	niceByteCeiling,
	niceCeiling,
	type StatsSample,
} from "#/lib/stats-history";
import { formatBytes } from "#/lib/units";
import { cn } from "#/lib/utils";
import { Graph } from "./graph";
import { reportsPlayers } from "./players";
import { useServerSocket } from "./socket";

const MIB = 1024 * 1024;
const RANGES = [
	"live",
	"quarter_hour",
	"hour",
	"day",
	"week",
	"month",
] as const;

const percent = (value: number) =>
	`${Number.isInteger(value) ? value : value.toFixed(1)}%`;
/** Averages have long fractions. */
const tenth = (value: number) => percent(Math.round(value * 10) / 10);
const bytesPerSecond = (value: number) => `${formatBytes(value)}/s`;

/** The top of the CPU graph: the server's limit, or a round number above the busiest moment. */
const cpuCeiling = (server: MyServer, peak: number) =>
	server.limits.cpu > 0 ? server.limits.cpu : niceCeiling(Math.max(100, peak));
const memoryCeiling = (server: MyServer, peak: number) =>
	server.limits.memory > 0
		? server.limits.memory * MIB
		: niceByteCeiling(Math.max(256 * MIB, peak));

/** CPU, memory and network below the console: live, or over the last 15 minutes to 30 days. */
export function ResourceGraphs({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const [range, setRange] = useState<(typeof RANGES)[number]>("live");

	return (
		<section className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="text-sm font-medium text-fg">
					{t("server.graphs.title")}
				</h2>
				{/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out as an inline pill in every browser. */}
				<div
					role="group"
					aria-label={t("server.graphs.range")}
					className="flex rounded-lg border border-border bg-surface p-0.5"
				>
					{RANGES.map((value) => (
						<button
							key={value}
							type="button"
							aria-pressed={range === value}
							onClick={() => setRange(value)}
							className={cn(
								"h-7 cursor-pointer rounded-md px-2.5 text-xs text-fg-muted outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-ring",
								range === value && "bg-active font-medium text-fg",
							)}
						>
							{t(`server.graphs.ranges.${value}`)}
						</button>
					))}
				</div>
			</div>
			{range === "live" ? (
				<LiveGraphs server={server} />
			) : (
				<HistoryGraphs server={server} range={range} />
			)}
		</section>
	);
}

/** The plot spans HISTORY_LENGTH slots with the newest sample on the right, so it fills in from the right. */
const slotX = (index: number, count: number) =>
	((HISTORY_LENGTH - count + index) / (HISTORY_LENGTH - 1)) * 100;

function LiveGraphs({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { history } = useServerSocket();
	const latest = history.at(-1);
	const peak = (pick: (sample: StatsSample) => number) =>
		Math.max(0, ...history.map(pick));
	const points = (...picks: ((sample: StatsSample) => number)[]) =>
		history.map((sample, index) => ({
			x: slotX(index, history.length),
			values: picks.map((pick) => pick(sample)),
			label:
				latest && latest.at - sample.at >= 1000
					? t("server.graphs.ago", {
							seconds: Math.round((latest.at - sample.at) / 1000),
						})
					: t("server.graphs.now"),
		}));
	const shared = {
		empty: t("server.graphs.waiting"),
		reach: 50 / (HISTORY_LENGTH - 1),
		legendValues: true,
	};

	return (
		<div className="grid gap-3 md:grid-cols-3">
			<Graph
				{...shared}
				title={t("server.graphs.cpu")}
				headline={latest ? percent(latest.cpu) : undefined}
				points={points((s) => s.cpu)}
				max={cpuCeiling(
					server,
					peak((s) => s.cpu),
				)}
				format={percent}
				series={[{ name: t("server.graphs.cpu"), color: "var(--series-1)" }]}
			/>
			<Graph
				{...shared}
				title={t("server.graphs.memory")}
				headline={latest ? formatBytes(latest.memory) : undefined}
				points={points((s) => s.memory)}
				max={memoryCeiling(
					server,
					peak((s) => s.memory),
				)}
				format={formatBytes}
				series={[{ name: t("server.graphs.memory"), color: "var(--series-1)" }]}
			/>
			<Graph
				{...shared}
				title={t("server.graphs.network")}
				points={points(
					(s) => s.rx,
					(s) => s.tx,
				)}
				max={niceByteCeiling(
					Math.max(
						peak((s) => s.rx),
						peak((s) => s.tx),
					),
				)}
				format={bytesPerSecond}
				series={[
					{ name: t("server.graphs.inbound"), color: "var(--series-1)" },
					{ name: t("server.graphs.outbound"), color: "var(--series-2)" },
				]}
			/>
		</div>
	);
}

const NOTHING: StatsHistory["points"] = [];

function HistoryGraphs({
	server,
	range,
}: {
	server: MyServer;
	range: StatsRange;
}) {
	const { t } = useTranslation();
	const { data, error } = useQuery({
		...getMyServerStatsOptions({
			path: { server: server.uuid },
			query: { range },
		}),
		refetchInterval: 60_000,
	});
	const recorded = data?.points ?? NOTHING;
	type Point = (typeof recorded)[number];
	const peak = (pick: (point: Point) => number) =>
		Math.max(0, ...recorded.map(pick));
	const points = (...picks: ((point: Point) => number)[]) =>
		data ? historyPoints(data, range, picks) : [];
	const mean = (
		pick: (point: Point) => number,
		format: (value: number) => string,
	) =>
		recorded.length > 0
			? t("server.graphs.average", { value: format(average(recorded, pick)) })
			: undefined;
	const minecraft = reportsPlayers(server);
	const disk = recorded.at(-1)?.disk;
	const shared = {
		empty: error
			? error.message
			: data
				? t("server.graphs.nothing")
				: t("server.graphs.loading"),
		// The quarter hour has only 15 points, so they are further apart.
		reach: range === "quarter_hour" ? 4 : 3,
		timeAxis: data ? timeLabels(data, range) : ["\u00a0"],
	};
	const peakLine = {
		name: t("server.graphs.peak"),
		color: "var(--series-1)",
		faint: true,
	};
	const averageLine = {
		name: t("server.graphs.averageLine"),
		color: "var(--series-1)",
	};

	return (
		<div className="grid gap-3 md:grid-cols-6">
			<Graph
				{...shared}
				className="md:col-span-3"
				title={t("server.graphs.cpu")}
				headline={mean((p) => p.cpu, tenth)}
				points={points(
					(p) => p.cpu,
					(p) => p.cpu_peak,
				)}
				max={cpuCeiling(
					server,
					peak((p) => p.cpu_peak),
				)}
				format={tenth}
				series={[averageLine, peakLine]}
			/>
			<Graph
				{...shared}
				className="md:col-span-3"
				title={t("server.graphs.memory")}
				headline={mean((p) => p.memory, formatBytes)}
				points={points(
					(p) => p.memory,
					(p) => p.memory_peak,
				)}
				max={memoryCeiling(
					server,
					peak((p) => p.memory_peak),
				)}
				format={formatBytes}
				series={[averageLine, peakLine]}
			/>
			<Graph
				{...shared}
				className={minecraft ? "md:col-span-2" : "md:col-span-3"}
				title={t("server.graphs.network")}
				points={points(
					(p) => p.rx,
					(p) => p.tx,
				)}
				max={niceByteCeiling(
					Math.max(
						peak((p) => p.rx),
						peak((p) => p.tx),
					),
				)}
				format={bytesPerSecond}
				series={[
					{ name: t("server.graphs.inbound"), color: "var(--series-1)" },
					{ name: t("server.graphs.outbound"), color: "var(--series-2)" },
				]}
			/>
			{minecraft ? (
				<Graph
					{...shared}
					className="md:col-span-2"
					title={t("server.graphs.players")}
					headline={
						recorded.length > 0
							? t("server.graphs.most", { value: peak((p) => p.players ?? 0) })
							: undefined
					}
					points={points((p) => p.players ?? 0)}
					// Even, since the middle of the axis can't be half a player.
					max={Math.max(
						4,
						2 * Math.ceil(niceCeiling(peak((p) => p.players ?? 0)) / 2),
					)}
					format={(value) => String(value)}
					series={[
						{ name: t("server.graphs.players"), color: "var(--series-1)" },
					]}
				/>
			) : null}
			<Graph
				{...shared}
				className={minecraft ? "md:col-span-2" : "md:col-span-3"}
				title={t("server.graphs.disk")}
				headline={disk !== undefined ? formatBytes(disk) : undefined}
				points={points((p) => p.disk)}
				max={
					server.limits.disk > 0
						? server.limits.disk * MIB
						: niceByteCeiling(peak((p) => p.disk))
				}
				format={formatBytes}
				series={[{ name: t("server.graphs.disk"), color: "var(--series-1)" }]}
			/>
		</div>
	);
}
