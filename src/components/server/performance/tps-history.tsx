import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyServerStatsOptions } from "#/api/generated/@tanstack/react-query.gen";
import type { MyServer } from "#/api/generated/types.gen";
import { Graph } from "#/components/server/graph";
import { RangePicker } from "#/components/server/range-picker";
import {
	historyPoints,
	type StatsRange,
	timeLabels,
} from "#/lib/resource-history";

const RANGES = [
	"hour",
	"half_day",
	"day",
	"week",
	"month",
] as const satisfies StatsRange[];
/** How many seconds apart the panel measures. */
const EVERY = 5 * 60;

/** The TPS over time, for a server that records it. */
export function TpsHistory({
	server,
	recording,
}: {
	server: MyServer;
	recording: boolean;
}) {
	const { t } = useTranslation();
	const [range, setRange] = useState<(typeof RANGES)[number]>("day");
	const { data, error } = useQuery({
		...getMyServerStatsOptions({
			path: { server: server.uuid },
			query: { range },
		}),
		refetchInterval: 60_000,
	});
	const measured = (data?.points ?? []).flatMap(({ at, tps }) =>
		tps == null ? [] : [{ at, tps }],
	);
	const points = data
		? historyPoints(
				{ ...data, step: Math.max(data.step, EVERY), points: measured },
				range,
				[(point) => point.tps],
			)
		: [];

	return (
		<section className="flex flex-col gap-3">
			<div className="flex flex-wrap items-end justify-between gap-2">
				<h2 className="text-sm font-medium text-fg">
					{t("server.performance.overTime")}
				</h2>
				<RangePicker ranges={RANGES} value={range} onChange={setRange} />
			</div>
			<Graph
				title={t("server.performance.tps")}
				headline={
					measured.length > 0
						? t("server.performance.lowest", {
								value: Math.min(...measured.map((point) => point.tps)).toFixed(
									1,
								),
							})
						: undefined
				}
				points={points}
				max={20}
				format={(value) => value.toFixed(1)}
				empty={
					error
						? error.message
						: !data
							? t("server.graphs.loading")
							: recording
								? t("server.performance.nothingYet")
								: t("server.performance.notRecording")
				}
				reach={5}
				timeAxis={data ? timeLabels(data, range) : ["\u00a0"]}
				series={[
					{ name: t("server.performance.tps"), color: "var(--series-1)" },
				]}
			/>
		</section>
	);
}
