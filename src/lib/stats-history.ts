import type { Stats } from "./wings-socket";

/** One point on the resource graphs. Network is a rate, in bytes per second. */
export interface StatsSample {
	at: number;
	cpu: number;
	memory: number;
	rx: number;
	tx: number;
	/** Wings reports network as running totals; the next rate is the change from these. */
	rxTotal: number;
	txTotal: number;
}

/** About two minutes at Wings' two-second stats interval. */
export const HISTORY_LENGTH = 60;

/** The history with `stats`, received at `at` milliseconds, added and the oldest dropped. */
export function addSample(
	history: StatsSample[],
	stats: Stats,
	at: number,
): StatsSample[] {
	const previous = history.at(-1);
	const seconds = previous ? (at - previous.at) / 1000 : 0;
	// A counter that went down means the container restarted, so there's no rate to show.
	const rate = (total: number, previousTotal: number | undefined) =>
		previousTotal === undefined || seconds <= 0 || total < previousTotal
			? 0
			: (total - previousTotal) / seconds;

	const sample: StatsSample = {
		at,
		cpu: stats.cpu_absolute,
		memory: stats.memory_bytes,
		rx: rate(stats.network.rx_bytes, previous?.rxTotal),
		tx: rate(stats.network.tx_bytes, previous?.txTotal),
		rxTotal: stats.network.rx_bytes,
		txTotal: stats.network.tx_bytes,
	};
	return [...history, sample].slice(-HISTORY_LENGTH);
}

/** A round number at or above `value` for the top of a graph: 1, 2 or 5 times a power of ten. */
export function niceCeiling(value: number): number {
	if (value <= 0) return 1;
	const power = 10 ** Math.floor(Math.log10(value));
	const step = [1, 2, 5, 10].find((m) => m * power >= value) ?? 10;
	return step * power;
}

/** A power of two at or above `bytes`, so byte axes top out at 512 MiB or 2 GiB rather than 1.86 GiB. */
export function niceByteCeiling(bytes: number): number {
	return bytes <= 1024 ? 1024 : 2 ** Math.ceil(Math.log2(bytes));
}
