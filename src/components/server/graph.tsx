import { useId, useState } from "react";
import { cn } from "#/lib/utils";

export interface GraphSeries {
	name: string;
	/** A CSS colour. */
	color: string;
	/** A thin line without a fill, for something secondary like the peak. */
	faint?: boolean;
}

export interface GraphPoint {
	/** 0 to 100, from left to right. */
	x: number;
	/** One value per series. */
	values: number[];
	/** Nothing is known between this point and the one before it, so the line breaks. */
	gap?: boolean;
	/** When it was, for the readout. */
	label: string;
}

/** The points between gaps, each drawn as its own line. */
export function segments(points: GraphPoint[]): GraphPoint[][] {
	const result: GraphPoint[][] = [];
	for (const point of points) {
		if (point.gap || result.length === 0) result.push([]);
		result[result.length - 1].push(point);
	}
	return result;
}

/** The point closest to `x`, or null when none is within `reach`. */
export function nearest(
	points: GraphPoint[],
	x: number,
	reach: number,
): number | null {
	let best: number | null = null;
	let distance = reach;
	points.forEach((point, index) => {
		const away = Math.abs(point.x - x);
		if (away <= distance) {
			best = index;
			distance = away;
		}
	});
	return best;
}

/** An area graph with a hover readout. Lines share one axis, from 0 to `max`. */
export function Graph({
	title,
	headline,
	points,
	series,
	max,
	format,
	empty,
	reach,
	legendValues = false,
	timeAxis,
	className,
}: {
	title: string;
	/** Shown across from the title. */
	headline?: string;
	points: GraphPoint[];
	series: GraphSeries[];
	max: number;
	format: (value: number) => string;
	/** Shown when there are no points. */
	empty: string;
	/** How far from a point the pointer may be, on the same 0 to 100 scale as `x`. */
	reach: number;
	/** Show each series' latest value in the legend. */
	legendValues?: boolean;
	/** Labels spread evenly below the plot. */
	timeAxis?: string[];
	className?: string;
}) {
	const id = useId();
	const [hovered, setHovered] = useState<number | null>(null);
	const y = (value: number) => 100 - Math.min(value / max, 1) * 100;
	const latest = points.at(-1);
	const point = hovered !== null ? points[hovered] : undefined;
	const lines = segments(points);
	const summary = latest
		? series.map((s, i) => `${s.name} ${format(latest.values[i])}`).join(", ")
		: empty;

	return (
		<figure
			className={cn(
				"flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4",
				className,
			)}
		>
			<figcaption className="flex items-baseline justify-between gap-4">
				<span className="text-sm font-medium text-fg">{title}</span>
				{headline ? (
					<span className="text-sm text-fg tabular-nums">{headline}</span>
				) : null}
			</figcaption>

			{/* Axis labels sit in a gutter on the left, clear of the data. */}
			<div className="relative h-36">
				<AxisLabel at={0} label={axisLabel(format(max))} />
				<AxisLabel at={50} label={axisLabel(format(max / 2))} />
				<div
					role="img"
					aria-label={`${title}: ${summary}`}
					className="absolute inset-y-0 right-0 left-[4.5rem] touch-pan-y"
					onPointerMove={(event) => {
						const rect = event.currentTarget.getBoundingClientRect();
						const x = ((event.clientX - rect.left) / rect.width) * 100;
						setHovered(nearest(points, x, reach));
					}}
					onPointerLeave={() => setHovered(null)}
				>
					<Gridline at={0} />
					<Gridline at={50} />
					<div className="absolute inset-x-0 bottom-0 border-t border-border" />

					{points.length === 0 ? (
						<p className="absolute inset-0 flex items-center justify-center text-center text-xs text-fg-subtle">
							{empty}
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
							{series.map((s, i) => (
								<g key={s.name}>
									{lines.map((line) => {
										const start = line[0].x;
										const path = line
											.map((p) => `${p.x},${y(p.values[i])}`)
											.join(" L");
										return (
											<g key={start}>
												{s.faint ? null : (
													<path
														d={`M${start},100 L${path} L${line[line.length - 1].x},100 Z`}
														fill={`url(#${id}-${i})`}
													/>
												)}
												{/* Drawn back to its start, so a point on its own still shows as a dot. */}
												<path
													d={
														line.length === 1 ? `M${path} L${path}` : `M${path}`
													}
													fill="none"
													stroke={s.color}
													strokeOpacity={s.faint ? 0.45 : 1}
													strokeWidth={s.faint ? 1 : 2}
													strokeLinejoin="round"
													strokeLinecap="round"
													vectorEffect="non-scaling-stroke"
												/>
											</g>
										);
									})}
								</g>
							))}
						</svg>
					)}

					{point ? (
						<Crosshair
							x={point.x}
							points={series.map((s, i) => ({
								name: s.name,
								color: s.color,
								y: y(point.values[i]),
							}))}
						>
							<p className="text-fg-subtle">{point.label}</p>
							{series.map((s, i) => (
								<p key={s.name} className="flex items-center gap-2">
									<Swatch series={s} />
									<span className="font-medium text-fg tabular-nums">
										{format(point.values[i])}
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

			{timeAxis ? (
				<div className="@container -mt-1.5 flex justify-between gap-2 pl-[4.5rem] text-[11px] text-fg-subtle tabular-nums">
					{timeAxis.map((label) => (
						// Only the first and last fit in a narrow graph.
						<span
							key={label}
							className="whitespace-nowrap not-first:not-last:@max-[12rem]:hidden"
						>
							{label}
						</span>
					))}
				</div>
			) : null}

			{series.length > 1 ? (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
					{series.map((s, i) => (
						<span key={s.name} className="flex items-center gap-1.5">
							<Swatch series={s} />
							{s.name}
							{legendValues && latest ? (
								<span className="text-fg tabular-nums">
									{format(latest.values[i])}
								</span>
							) : null}
						</span>
					))}
				</div>
			) : null}
		</figure>
	);
}

function Swatch({ series }: { series: GraphSeries }) {
	return (
		<span
			aria-hidden
			className={cn(
				"w-3 rounded-full",
				series.faint ? "h-px opacity-60" : "h-0.5",
			)}
			style={{ background: series.color }}
		/>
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
			className="absolute left-0 w-[3.75rem] -translate-y-1/2 text-right text-[11px] whitespace-nowrap text-fg-subtle tabular-nums"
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
	points: { name: string; color: string; y: number }[];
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
					key={point.name}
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
