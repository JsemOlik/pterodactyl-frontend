import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { MyServer } from "#/api/generated/types.gen";
import {
	HISTORY_LENGTH,
	niceByteCeiling,
	niceCeiling,
	type StatsSample,
} from "#/lib/stats-history";
import { formatBytes } from "#/lib/units";
import { cn } from "#/lib/utils";
import { useServerSocket } from "./socket";

const MIB = 1024 * 1024;

/** CPU, memory and network over the last couple of minutes, below the console. */
export function ResourceGraphs({ server }: { server: MyServer }) {
	const { t } = useTranslation();
	const { history } = useServerSocket();
	const peak = (pick: (sample: StatsSample) => number) =>
		Math.max(0, ...history.map(pick));
	const { cpu, memory } = server.limits;
	const bytesPerSecond = (value: number) => `${formatBytes(value)}/s`;

	return (
		<div className="grid gap-3 md:grid-cols-3">
			<Graph
				title={t("server.graphs.cpu")}
				history={history}
				max={
					cpu > 0
						? cpu
						: niceCeiling(
								Math.max(
									100,
									peak((s) => s.cpu),
								),
							)
				}
				format={(value) =>
					`${Number.isInteger(value) ? value : value.toFixed(1)}%`
				}
				series={[
					{
						name: t("server.graphs.cpu"),
						color: "var(--series-1)",
						pick: (s) => s.cpu,
					},
				]}
			/>
			<Graph
				title={t("server.graphs.memory")}
				history={history}
				max={
					memory > 0
						? memory * MIB
						: niceByteCeiling(
								Math.max(
									256 * MIB,
									peak((s) => s.memory),
								),
							)
				}
				format={formatBytes}
				series={[
					{
						name: t("server.graphs.memory"),
						color: "var(--series-1)",
						pick: (s) => s.memory,
					},
				]}
			/>
			<Graph
				title={t("server.graphs.network")}
				history={history}
				max={niceByteCeiling(
					Math.max(
						peak((s) => s.rx),
						peak((s) => s.tx),
					),
				)}
				format={bytesPerSecond}
				series={[
					{
						name: t("server.graphs.inbound"),
						color: "var(--series-1)",
						pick: (s) => s.rx,
					},
					{
						name: t("server.graphs.outbound"),
						color: "var(--series-2)",
						pick: (s) => s.tx,
					},
				]}
			/>
		</div>
	);
}

interface Series {
	name: string;
	color: string;
	pick: (sample: StatsSample) => number;
}

/** The plot spans HISTORY_LENGTH slots with the newest sample on the right, so it fills in from the right. */
const slotX = (index: number, count: number) =>
	((HISTORY_LENGTH - count + index) / (HISTORY_LENGTH - 1)) * 100;

function Graph({
	title,
	history,
	series,
	max,
	format,
}: {
	title: string;
	history: StatsSample[];
	series: Series[];
	max: number;
	format: (value: number) => string;
}) {
	const { t } = useTranslation();
	const id = useId();
	const [hovered, setHovered] = useState<number | null>(null);
	const count = history.length;
	const y = (value: number) => 100 - Math.min(value / max, 1) * 100;
	const latest = history.at(-1);
	const point = hovered !== null ? history[hovered] : undefined;

	const summary = latest
		? series.map((s) => `${s.name} ${format(s.pick(latest))}`).join(", ")
		: t("server.graphs.waiting");

	return (
		<figure className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
			<figcaption className="flex items-baseline justify-between gap-4">
				<span className="text-sm font-medium text-fg">{title}</span>
				{series.length === 1 && latest ? (
					<span className="font-mono text-sm text-fg tabular-nums">
						{format(series[0].pick(latest))}
					</span>
				) : null}
			</figcaption>

			{/* Axis labels sit in a gutter on the left, clear of the data. */}
			<div className="relative h-36">
				<AxisLabel at={0} label={axisLabel(format(max))} />
				<AxisLabel at={50} label={axisLabel(format(max / 2))} />
				<div
					role="img"
					aria-label={`${title}: ${summary}`}
					className="absolute inset-y-0 right-0 left-[4.5rem] touch-none"
					onPointerMove={(event) => {
						if (count === 0) return;
						const rect = event.currentTarget.getBoundingClientRect();
						const slot = Math.round(
							((event.clientX - rect.left) / rect.width) * (HISTORY_LENGTH - 1),
						);
						const index = slot - (HISTORY_LENGTH - count);
						setHovered(index >= 0 && index < count ? index : null);
					}}
					onPointerLeave={() => setHovered(null)}
				>
					<Gridline at={0} />
					<Gridline at={50} />
					<div className="absolute inset-x-0 bottom-0 border-t border-border" />

					{count === 0 ? (
						<p className="absolute inset-0 flex items-center justify-center text-xs text-fg-subtle">
							{t("server.graphs.waiting")}
						</p>
					) : (
						<svg
							aria-hidden="true"
							viewBox="0 0 100 100"
							preserveAspectRatio="none"
							className="absolute inset-0 size-full overflow-visible"
						>
							<defs>
								{series.map((s, i) => (
									<linearGradient
										key={s.name}
										id={`${id}-${i}`}
										x1="0"
										x2="0"
										y1="0"
										y2="1"
									>
										<stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
										<stop offset="100%" stopColor={s.color} stopOpacity={0} />
									</linearGradient>
								))}
							</defs>
							{series.map((s, i) => {
								const line = history
									.map(
										(sample, index) =>
											`${slotX(index, count)},${y(s.pick(sample))}`,
									)
									.join(" L");
								return (
									<g key={s.name}>
										<path
											d={`M${slotX(0, count)},100 L${line} L100,100 Z`}
											fill={`url(#${id}-${i})`}
										/>
										<path
											d={`M${line}`}
											fill="none"
											stroke={s.color}
											strokeWidth={2}
											strokeLinejoin="round"
											strokeLinecap="round"
											vectorEffect="non-scaling-stroke"
										/>
									</g>
								);
							})}
						</svg>
					)}

					{point && hovered !== null ? (
						<Crosshair
							x={slotX(hovered, count)}
							points={series.map((s) => ({
								color: s.color,
								y: y(s.pick(point)),
							}))}
						>
							<p className="text-fg-subtle">
								{latest && latest.at - point.at >= 1000
									? t("server.graphs.ago", {
											seconds: Math.round((latest.at - point.at) / 1000),
										})
									: t("server.graphs.now")}
							</p>
							{series.map((s) => (
								<p key={s.name} className="flex items-center gap-2">
									<span
										aria-hidden
										className="h-0.5 w-3 rounded-full"
										style={{ background: s.color }}
									/>
									<span className="font-mono font-medium text-fg tabular-nums">
										{format(s.pick(point))}
									</span>
									{series.length > 1 ? (
										<span className="text-fg-muted">{s.name}</span>
									) : null}
								</p>
							))}
						</Crosshair>
					) : null}
				</div>
			</div>

			{/* Two series get a legend that names them and reads out their current values. */}
			{series.length > 1 ? (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
					{series.map((s) => (
						<span key={s.name} className="flex items-center gap-1.5">
							<span
								aria-hidden
								className="h-0.5 w-3 rounded-full"
								style={{ background: s.color }}
							/>
							{s.name}
							{latest ? (
								<span className="font-mono text-fg tabular-nums">
									{format(s.pick(latest))}
								</span>
							) : null}
						</span>
					))}
				</div>
			) : null}
		</figure>
	);
}

function Gridline({ at }: { at: number }) {
	return (
		<div
			className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border"
			style={{ top: `${at}%` }}
		/>
	);
}

/** "1.00 MiB/s" reads as "1 MiB/s" on an axis, where every value is round. */
const axisLabel = (label: string) => label.replace(/\.0+(?=\D|$)/, "");

function AxisLabel({ at, label }: { at: number; label: string }) {
	return (
		<span
			className="absolute left-0 w-[3.75rem] -translate-y-1/2 text-right font-mono text-[11px] whitespace-nowrap text-fg-subtle tabular-nums"
			style={{ top: `${at}%` }}
		>
			{label}
		</span>
	);
}

/** A hairline at the hovered sample, a dot on each series, and the readout beside it. */
function Crosshair({
	x,
	points,
	children,
}: {
	x: number;
	points: { color: string; y: number }[];
	children: React.ReactNode;
}) {
	const flip = x > 60;
	return (
		<div className="pointer-events-none absolute inset-0">
			<div
				className="absolute inset-y-0 w-px bg-fg-subtle/60"
				style={{ left: `${x}%` }}
			/>
			{points.map((point) => (
				<span
					key={point.color + point.y}
					className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface"
					style={{ left: `${x}%`, top: `${point.y}%`, background: point.color }}
				/>
			))}
			<div
				className={cn(
					"absolute top-1 flex flex-col gap-1 rounded-lg border border-border bg-surface-raised px-2.5 py-2 text-xs whitespace-nowrap shadow-popover",
					flip ? "-translate-x-full -ml-3" : "ml-3",
				)}
				style={{ left: `${x}%` }}
			>
				{children}
			</div>
		</div>
	);
}
