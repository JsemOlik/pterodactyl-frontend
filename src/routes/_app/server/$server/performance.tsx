import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
	getMyServerPerformanceOptions,
	getMyServerPerformanceQueryKey,
	updateMyServerPerformanceMutation,
} from "#/api/generated/@tanstack/react-query.gen";
import type { LagSpike } from "#/api/generated/types.gen";
import { Check } from "#/components/server/performance/check";
import { TpsHistory } from "#/components/server/performance/tps-history";
import { useMyServer } from "#/components/server/use-server";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import { Switch } from "#/components/ui/switch";

export const Route = createFileRoute("/_app/server/$server/performance")({
	component: PerformancePage,
});

function PerformancePage() {
	const { t } = useTranslation();
	const server = useMyServer();
	const queryClient = useQueryClient();
	const path = { server: server.uuid };
	const { data, error } = useQuery({
		...getMyServerPerformanceOptions({ path }),
		refetchInterval: 60_000,
	});
	const update = useMutation({
		...updateMyServerPerformanceMutation(),
		onSettled: () =>
			queryClient.invalidateQueries({
				queryKey: getMyServerPerformanceQueryKey({ path }),
			}),
	});

	if (error && !data) {
		return <p className="text-sm text-danger">{error.message}</p>;
	}
	if (!data) return <Skeleton className="h-64" />;

	const recording = update.isPending
		? update.variables.body.record_tps
		: data.record_tps;
	return (
		<div className="flex flex-col gap-4">
			<Check server={server} />
			<TpsHistory server={server} recording={recording} />
			<div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3.5">
				<Switch
					id="record-tps"
					checked={recording}
					disabled={update.isPending}
					onCheckedChange={(record_tps) =>
						update.mutate({ path, body: { record_tps } })
					}
				/>
				<label htmlFor="record-tps" className="text-sm">
					<span className="font-medium text-fg">
						{t("server.performance.record")}
					</span>
					<span className="block text-fg-muted">
						{t("server.performance.recordBody")}
					</span>
				</label>
			</div>
			<Spikes spikes={data.spikes} />
		</div>
	);
}

/** When the game itself wrote that it fell behind. */
function Spikes({ spikes }: { spikes: LagSpike[] }) {
	const { t } = useTranslation();
	return (
		<Card>
			<CardHeader>
				<CardTitle>{t("server.performance.spikes")}</CardTitle>
				<CardDescription>{t("server.performance.spikesBody")}</CardDescription>
			</CardHeader>
			<CardContent>
				{spikes.length === 0 ? (
					<p className="text-sm text-fg-muted">
						{t("server.performance.noSpikes")}
					</p>
				) : (
					<ul className="flex max-h-56 flex-col gap-1 overflow-y-auto text-sm">
						{spikes.map((spike, index) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: two can have the same time and length.
							<li key={index} className="flex gap-3 tabular-nums">
								<span className="text-fg">{spike.time}</span>
								<span className="text-fg-muted">
									{t("server.performance.behindBy", {
										seconds: (spike.behind_ms / 1000).toFixed(1),
									})}
								</span>
							</li>
						))}
					</ul>
				)}
			</CardContent>
		</Card>
	);
}
