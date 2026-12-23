import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getNodeStatsOptions } from "#/api/generated/@tanstack/react-query.gen";
import type {
	NodeResource,
	NodeStatsHistory,
	NodeStatsPoint,
} from "#/api/generated/types.gen";
import { Graph } from "#/components/server/graph";
import { RangePicker } from "#/components/server/range-picker";
import {
	average,
	historyPoints,
	type StatsRange,
	timeLabels,
} from "#/lib/resource-history";
import { niceByteCeiling, niceCeiling } from "#/lib/stats-history";
import { formatBytes } from "#/lib/units";

const MIB = 1024 * 1024;
const RANGES = [
	"quarter_hour",
	"hour",
	"half_day",
	"day",
	"week",
	"month",
] as const satisfies StatsRange[];
const NOTHING: NodeStatsHistory["points"] = [];
const percent = (value: number) => `${Math.round(value * 10) / 10}%`;

/** What the node's servers used together over time. `cpus` is how many threads the machine has, once that's known. */
export function NodeGraphs({
	node,
	cpus,
}: {
	node: NodeResource;
	cpus: number | undefined;
}) {
	const { t } = useTranslation();
	const [range, setRange] = useState<(typeof RANGES)[number]>("day");
	const { data, error } = useQuery({
		...getNodeStatsOptions({ path: { node: node.id }, query: { range } }),
		refetchInterval: 60_000,
	});
	const recorded = data?.points ?? NOTHING;
	const peak = (pick: (point: NodeStatsPoint) => number) =>
		Math.max(0, ...recorded.map(pick));
	const points = (...picks: ((point: NodeStatsPoint) => number)[]) =>
		data ? historyPoints(data, range, picks) : [];
	const mean = (
		pick: (point: NodeStatsPoint) => number,
		format: (value: number) => string,
	) =>
		recorded.length > 0
			? t("server.graphs.average", { value: format(average(recorded, pick)) })
			: undefined;
	/** The node's own size, unless the servers went over it. */
	const byteCeiling = (mebibytes: number, most: number) =>
		most > mebibytes * MIB ? niceByteCeiling(most) : mebibytes * MIB;
	const cpuPeak = peak((p) => p.cpu_peak);
	const cpuCapacity = (cpus ?? 0) * 100;
	const disk = recorded.at(-1)?.disk;
	const shared = {
		empty: error
			? error.message
			: data
				? t("admin.node.usage.nothing")
				: t("server.graphs.loading"),
		// The quarter hour has only 15 points, so they are further apart.
		reach: range === "quarter_hour" ? 4 : 3,
		timeAxis: data ? timeLabels(data, range) : ["\u00a0"],
	};
	const lines = [
		{ name: t("server.graphs.averageLine"), color: "var(--series-1)" },
		{ name: t("server.graphs.peak"), color: "var(--series-1)", faint: true },
	];

	return (
		<section className="flex flex-col gap-3 lg:col-span-2">
			<div className="flex flex-wrap items-end justify-between gap-2">
				<div>
					<h2 className="text-sm font-medium text-fg">
						{t("admin.node.usage.title")}
					</h2>
					<p className="text-xs text-fg-muted">{t("admin.node.usage.body")}</p>
				</div>
				<RangePicker ranges={RANGES} value={range} onChange={setRange} />
			</div>
			<div className="grid gap-3 md:grid-cols-3">
				<Graph
					{...shared}
					title={t("server.graphs.cpu")}
					headline={mean((p) => p.cpu, percent)}
					points={points(
						(p) => p.cpu,
						(p) => p.cpu_peak,
					)}
					max={
						cpuCapacity >= cpuPeak && cpuCapacity > 0
							? cpuCapacity
							: niceCeiling(Math.max(100, cpuPeak))
					}
					format={percent}
					series={lines}
				/>
				<Graph
					{...shared}
					title={t("server.graphs.memory")}
					headline={mean((p) => p.memory, formatBytes)}
					points={points(
						(p) => p.memory,
						(p) => p.memory_peak,
					)}
					max={byteCeiling(
						node.memory,
						peak((p) => p.memory_peak),
					)}
					format={formatBytes}
					series={lines}
				/>
				<Graph
					{...shared}
					title={t("server.graphs.disk")}
					headline={disk !== undefined ? formatBytes(disk) : undefined}
					points={points((p) => p.disk)}
					max={byteCeiling(
						node.disk,
						peak((p) => p.disk),
					)}
					format={formatBytes}
					series={[{ name: t("server.graphs.disk"), color: "var(--series-1)" }]}
				/>
			</div>
		</section>
	);
}
