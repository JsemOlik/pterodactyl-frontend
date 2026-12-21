import {
	type ConflictChoice,
	copyName,
	type Existing,
	listDestination,
} from "./conflicts";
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
	| "skipped"
	| "canceled";

export type Upload = UploadInput & {
	id: number;
	batch: number;
	policy?: ConflictChoice;
	filename?: string;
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
/** How long a folder's listing may vouch that a name is free. */
const LISTING_MS = 5000;

export function totals(entries: readonly Upload[]) {
	let sent = 0;
	let size = 0;
	let pending = 0;
	let done = 0;
	let failed = 0;
	let canceled = 0;
	let skipped = 0;
	for (const item of entries) {
		if (item.status === "failed") failed++;
		else if (item.status === "canceled") canceled++;
		else if (item.status === "skipped") skipped++;
		else {
			if (item.status === "done") done++;
			else pending++;
			sent += item.sent;
			size += item.source.size;
		}
	}
	return { sent, size, pending, done, failed, canceled, skipped };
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

export type Conflict = {
	item: Upload;
	existing: Existing;
	suggestion: string;
	canOverwrite: boolean;
	more: boolean;
	choose: (choice: ConflictChoice, applyAll: boolean) => void;
};
type State = {
	entries: readonly Upload[];
	speed?: number;
	conflict?: Conflict;
};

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
	private nextBatch = 0;
	private scans = new Set<AbortController>();
	private current?: { id: number; controller: AbortController; sent: number };
	private rate?: TransferRate;
	private lastSample = 0;
	private timer?: ReturnType<typeof setInterval>;
	/** The names in the folder last uploaded to, so its files don't each need a listing. */
	private known?: { folder: string; names: Set<string>; time: number };

	constructor(
		private readonly options: {
			/** A server's files changed; called once its uploads are all finished. */
			refresh: (server: string) => void;
			/** Everything queued has finished. */
			settled?: (result: Settled) => void;
			send?: typeof uploadFile;
			list?: typeof listDestination;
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
		const batch = this.nextBatch++;
		const kept = this.state.entries.filter(
			(item) =>
				item.status !== "done" &&
				item.status !== "canceled" &&
				item.status !== "skipped",
		);
		const busy = kept.some(
			(item) => item.status === "queued" || item.status === "sending",
		);
		this.publish({
			entries: [
				...(busy ? this.state.entries : kept),
				...inputs.map(({ dir, source }) => ({
					id: this.nextId++,
					batch,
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
					? {
							...item,
							batch: this.nextBatch++,
							policy: undefined,
							status: "queued",
							sent: 0,
							error: undefined,
						}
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
		// Time spent waiting for an answer isn't upload time.
		if (!this.state.conflict && this.rate && now - this.lastSample >= 1000) {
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

	private measure() {
		const now = this.now();
		this.rate = new TransferRate(now);
		this.lastSample = now;
	}

	private start() {
		if (this.timer) return;
		this.measure();
		this.timer = setInterval(() => this.tick(), TICK_MS);
	}

	private stop() {
		clearInterval(this.timer);
		this.timer = undefined;
		this.rate = undefined;
		this.publish({ speed: undefined });
	}

	private ask(
		item: Upload,
		existing: Existing,
		suggestion: string,
		canOverwrite: boolean,
		signal: AbortSignal,
	) {
		const remaining = (other: Upload) =>
			other.batch === item.batch &&
			other.status === "queued" &&
			!("kind" in other.source);
		return new Promise<ConflictChoice>((resolve, reject) => {
			const abort = () => {
				this.measure();
				this.publish({ conflict: undefined });
				reject(signal.reason);
			};
			signal.addEventListener("abort", abort, { once: true });
			const choose = (choice: ConflictChoice, applyAll: boolean) => {
				if (
					this.state.conflict?.choose !== choose ||
					(choice === "overwrite" && !canOverwrite)
				)
					return;
				signal.removeEventListener("abort", abort);
				this.measure();
				this.publish({
					conflict: undefined,
					entries: applyAll
						? this.state.entries.map((other) =>
								remaining(other) ? { ...other, policy: choice } : other,
							)
						: this.state.entries,
				});
				resolve(choice);
			};
			this.publish({
				speed: undefined,
				conflict: {
					item,
					existing,
					suggestion,
					canOverwrite,
					more: this.state.entries.some(remaining),
					choose,
				},
			});
		});
	}

	private async destination(item: Upload, signal: AbortSignal) {
		const name = item.filename ?? item.source.name;
		const folder = `${item.server.uuid}:${item.dir}`;
		const known = this.known;
		// Only a free name is taken from memory; a possible conflict is always looked up again.
		if (
			known?.folder === folder &&
			this.now() - known.time < LISTING_MS &&
			!known.names.has(name)
		) {
			known.names.add(name);
			return name;
		}
		const list = async (...args: Parameters<typeof listDestination>) => {
			const time = this.now();
			const entries = await (this.options.list ?? listDestination)(...args);
			this.known = {
				folder,
				names: new Set([...entries.map((entry) => entry.name), name]),
				time,
			};
			return entries;
		};
		const suggest = (listing: Existing[]) => {
			const taken = new Set(listing.map((e) => e.name));
			for (const other of this.state.entries) {
				if (
					other.server.uuid === item.server.uuid &&
					other.dir === item.dir &&
					other.status === "queued"
				)
					taken.add(other.filename ?? other.source.name);
			}
			return copyName(name, taken);
		};
		const reserve = (copy: string) => {
			this.known?.names.add(copy);
			return copy;
		};
		let entries = await list(item.server.uuid, item.dir, signal);
		let choice = item.policy;
		while (true) {
			signal.throwIfAborted();
			const existing = entries.find((e) => e.name === name);
			if (!existing) return name;
			const canOverwrite =
				existing.file && !existing.directory && !existing.symlink;
			if (choice === "skip") return null;
			if (choice === "keep") return reserve(suggest(entries));
			if (choice === "overwrite" && canOverwrite) return name;
			const selected = await this.ask(
				item,
				existing,
				suggest(entries),
				canOverwrite,
				signal,
			);
			signal.throwIfAborted();
			if (selected === "skip") return null;
			// Refresh after the prompt. Never replace a different version on
			// the strength of the size and timestamp shown for the old one.
			entries = await list(item.server.uuid, item.dir, signal);
			if (selected === "keep") return reserve(suggest(entries));
			const latest = entries.find((e) => e.name === name);
			choice =
				latest?.modified === existing.modified && latest.size === existing.size
					? "overwrite"
					: undefined;
		}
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
				const filename = await this.destination(item, controller.signal);
				controller.signal.throwIfAborted();
				if (filename === null) {
					this.patch(item.id, { status: "skipped" });
					return;
				}
				if (filename !== item.source.name) this.patch(item.id, { filename });
				await (this.options.send ?? uploadFile)(
					item.server.uuid,
					item.dir,
					item.source,
					controller.signal,
					progress,
					filename,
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
