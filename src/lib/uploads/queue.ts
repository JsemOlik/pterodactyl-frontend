import {
	readSelection,
	type UploadInput,
	type UploadSelection,
} from "./selection";
import { createFolder, uploadFile } from "./send";

/** Where an upload goes. */
export type Destination = { uuid: string; name: string; short_id: string };

export type UploadStatus =
	| "queued"
	| "sending"
	| "done"
	| "failed"
	| "canceled";

export type Upload = UploadInput & {
	id: number;
	server: Destination;
	/** File bytes sent so far. */
	sent: number;
	status: UploadStatus;
	error?: string;
};

/** How a batch ended, once nothing is left to send. */
export type Settled = { done: number; failed: number };

/** How often progress and speed reach the screen, at most. */
export const TICK_MS = 250;
const SPEED_WINDOW_MS = 5000;

export function totals(entries: readonly Upload[]) {
	let sent = 0;
	let size = 0;
	let pending = 0;
	let done = 0;
	let failed = 0;
	let canceled = 0;
	for (const item of entries) {
		if (item.status === "failed") failed++;
		else if (item.status === "canceled") canceled++;
		else {
			if (item.status === "done") done++;
			else pending++;
			sent += item.sent;
			size += item.source.size;
		}
	}
	return { sent, size, pending, done, failed, canceled };
}

/** The bytes left to send and, once there's a measured speed, how long that takes. */
export function estimate(
	entries: readonly Upload[],
	speed: number | undefined,
) {
	const { sent, size } = totals(entries);
	const remaining = size - sent;
	const seconds =
		speed && remaining > 0 ? Math.ceil(remaining / speed) : undefined;
	return { remaining, seconds };
}

/** Bytes per second over the last few seconds, by real elapsed time (timers slow down in background tabs). */
export class TransferRate {
	bytes = 0;
	private samples: { time: number; bytes: number }[];

	constructor(now: number) {
		this.samples = [{ time: now, bytes: 0 }];
	}

	sample(now: number): number | undefined {
		this.samples.push({ time: now, bytes: this.bytes });
		while (
			this.samples.length > 2 &&
			this.samples[1].time <= now - SPEED_WINDOW_MS
		)
			this.samples.shift();
		const first = this.samples[0];
		const elapsed = now - first.time;
		return elapsed >= 500
			? (1000 * (this.bytes - first.bytes)) / elapsed
			: undefined;
	}
}

type State = { entries: readonly Upload[]; speed?: number };

/**
 * Uploads files one after another, so two drops onto the same path can't interleave.
 *
 * Progress is gathered as it arrives but published at most every {@link TICK_MS}, so a fast
 * upload doesn't redraw the page hundreds of times a second. Status changes publish at once.
 */
export class UploadQueue {
	private state: State = { entries: [] };
	private listeners = new Set<() => void>();
	private nextId = 0;
	private scans = new Set<AbortController>();
	private current?: { id: number; controller: AbortController; sent: number };
	private rate?: TransferRate;
	private lastSample = 0;
	private timer?: ReturnType<typeof setInterval>;

	constructor(
		private readonly options: {
			/** A server's files changed; called once its uploads are all finished. */
			refresh: (server: string) => void;
			/** Everything queued has finished. */
			settled?: (result: Settled) => void;
			send?: typeof uploadFile;
			createFolder?: typeof createFolder;
			now?: () => number;
		},
	) {}

	subscribe = (notify: () => void) => {
		this.listeners.add(notify);
		return () => {
			this.listeners.delete(notify);
		};
	};

	snapshot = () => this.state;

	private now() {
		return (this.options.now ?? (() => performance.now()))();
	}

	private publish(next: Partial<State>) {
		this.state = { ...this.state, ...next };
		for (const notify of this.listeners) notify();
	}

	private patch(id: number, patch: Partial<Upload>) {
		this.publish({
			entries: this.state.entries.map((item) =>
				item.id === id ? { ...item, ...patch } : item,
			),
		});
	}

	add(server: Destination, dir: string, files: File[]) {
		this.enqueue(
			server,
			files.map((source) => ({ dir, source })),
		);
	}

	async addSelection(
		server: Destination,
		dir: string,
		selection: UploadSelection,
		controller: AbortController,
	) {
		this.scans.add(controller);
		try {
			const inputs = await readSelection(selection, dir, controller.signal);
			if (!controller.signal.aborted) this.enqueue(server, inputs);
		} finally {
			this.scans.delete(controller);
		}
	}

	private enqueue(server: Destination, inputs: UploadInput[]) {
		// Finished uploads make way for the new ones; failed ones stay until retried or cleared.
		const kept = this.state.entries.filter(
			(item) => item.status !== "done" && item.status !== "canceled",
		);
		const busy = kept.some(
			(item) => item.status === "queued" || item.status === "sending",
		);
		this.publish({
			entries: [
				...(busy ? this.state.entries : kept),
				...inputs.map(({ dir, source }) => ({
					id: this.nextId++,
					server: {
						uuid: server.uuid,
						name: server.name,
						short_id: server.short_id,
					},
					dir,
					source,
					sent: 0,
					status: "queued" as const,
				})),
			],
		});
		void this.run();
	}

	/** Cancels one upload, or all of them. */
	cancel(id?: number) {
		if (id === undefined) for (const scan of this.scans) scan.abort();
		this.publish({
			entries: this.state.entries.map((item) =>
				(id === undefined || item.id === id) &&
				(item.status === "sending" || item.status === "queued")
					? { ...item, status: "canceled" }
					: item,
			),
		});
		if (this.current && (id === undefined || this.current.id === id))
			this.current.controller.abort();
	}

	/** Removes finished uploads, if nothing is still going. */
	clear() {
		if (!totals(this.state.entries).pending) this.publish({ entries: [] });
	}

	retry(id: number) {
		this.publish({
			entries: this.state.entries.map((item) =>
				item.id === id && item.status === "failed"
					? { ...item, status: "queued", sent: 0, error: undefined }
					: item,
			),
		});
		void this.run();
	}

	/** Moves the latest progress and speed onto the screen. */
	private tick() {
		const current = this.current;
		const now = this.now();
		let speed = this.state.speed;
		if (this.rate && now - this.lastSample >= 1000) {
			this.lastSample = now;
			speed = this.rate.sample(now) ?? speed;
		}
		const entry = current
			? this.state.entries.find((item) => item.id === current.id)
			: undefined;
		const moved = entry?.status === "sending" && entry.sent !== current?.sent;
		if (!moved && speed === this.state.speed) return;
		this.publish({
			speed,
			entries:
				moved && current
					? this.state.entries.map((item) =>
							item.id === current.id ? { ...item, sent: current.sent } : item,
						)
					: this.state.entries,
		});
	}

	private start() {
		if (this.timer) return;
		const now = this.now();
		this.rate = new TransferRate(now);
		this.lastSample = now;
		this.timer = setInterval(() => this.tick(), TICK_MS);
	}

	private stop() {
		clearInterval(this.timer);
		this.timer = undefined;
		this.rate = undefined;
		this.publish({ speed: undefined });
	}

	private async run() {
		if (this.current) return;
		const item = this.state.entries.find((entry) => entry.status === "queued");
		if (!item) {
			if (this.timer) {
				this.stop();
				const { done, failed } = totals(this.state.entries);
				this.options.settled?.({ done, failed });
			}
			return;
		}
		this.start();
		const controller = new AbortController();
		const current = { id: item.id, controller, sent: 0 };
		this.current = current;
		this.patch(item.id, { status: "sending", sent: 0 });
		const progress = (sent: number) => {
			if (controller.signal.aborted) return;
			// Count only new bytes, so the speed never goes backwards.
			if (this.rate) this.rate.bytes += Math.max(0, sent - current.sent);
			current.sent = sent;
		};
		try {
			if ("kind" in item.source) {
				await (this.options.createFolder ?? createFolder)(
					item.server.uuid,
					item.dir,
					item.source.name,
					controller.signal,
				);
			} else {
				await (this.options.send ?? uploadFile)(
					item.server.uuid,
					item.dir,
					item.source,
					controller.signal,
					progress,
				);
			}
			progress(item.source.size);
			if (!controller.signal.aborted)
				this.patch(item.id, { status: "done", sent: item.source.size });
		} catch (error) {
			if (!controller.signal.aborted)
				this.patch(item.id, {
					status: "failed",
					error: error instanceof Error ? error.message : String(error),
				});
		} finally {
			this.current = undefined;
			const uuid = item.server.uuid;
			const more = this.state.entries.some(
				(entry) =>
					entry.server.uuid === uuid &&
					(entry.status === "queued" || entry.status === "sending"),
			);
			if (!more) this.options.refresh(uuid);
			void this.run();
		}
	}
}
