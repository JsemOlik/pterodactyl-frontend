import { getMyServerFileUpload } from "#/api/generated";
import i18n from "#/i18n";

export async function uploadFile(
	server: string,
	dir: string,
	file: File,
	signal: AbortSignal,
	progress: (bytes: number) => void,
) {
	// Wings consumes the signed URL on first use, including aborted requests.
	const { data } = await getMyServerFileUpload({
		path: { server },
		signal,
		throwOnError: true,
	});
	signal.throwIfAborted();
	const url = new URL(data.url);
	url.searchParams.set("directory", dir);
	const form = new FormData();
	form.append("files", file, file.name);
	await new Promise<void>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		const abort = () => xhr.abort();
		xhr.upload.onprogress = (event) => {
			// Include only file bytes in the total, excluding multipart framing.
			if (event.lengthComputable && event.total)
				progress(Math.floor(file.size * (event.loaded / event.total)));
		};
		xhr.onload = () => {
			if (xhr.status >= 200 && xhr.status < 300) return resolve();
			const message = xhr.response?.error;
			reject(
				new Error(
					typeof message === "string"
						? message
						: i18n.t("server.files.uploadStatus", { status: xhr.status }),
				),
			);
		};
		xhr.onerror = () => reject(new Error(i18n.t("server.files.uploadNetwork")));
		xhr.onabort = () => reject(signal.reason);
		xhr.onloadend = () => signal.removeEventListener("abort", abort);
		xhr.open("POST", url);
		xhr.responseType = "json";
		signal.addEventListener("abort", abort, { once: true });
		progress(0);
		xhr.send(form);
	});
}

type Destination = { uuid: string; name: string; short_id: string };

type Entry = {
	server: Destination;
	id: number;
	dir: string;
	file: File;
	sent: number;
	speed?: number;
	overallSpeed?: number;
	status: "queued" | "sending" | "done" | "failed" | "canceled";
	error?: string;
};

export function totals(entries: readonly Entry[]) {
	let sent = 0,
		size = 0,
		pending = 0,
		done = 0,
		failed = 0;
	for (const item of entries) {
		if (item.status === "failed") {
			failed++;
			continue;
		}
		if (item.status === "canceled") continue;
		if (item.status === "done") done++;
		else pending++;
		sent += item.sent;
		size += item.file.size;
	}
	return { sent, size, pending, done, failed };
}

// Only one transfer is active. Queued completion times include the wait
// behind that transfer and all earlier queued files, even across servers.
export function estimates(entries: readonly Entry[]) {
	const current = entries.find((item) => item.status === "sending");
	const queued = new Map<number, number>();
	if (!current) return { queued };
	const { speed, overallSpeed } = current;
	let remaining = current.file.size - current.sent;
	const fileSeconds =
		speed && remaining ? Math.ceil(remaining / speed) : undefined;
	for (const entry of entries) {
		if (entry.status !== "queued") continue;
		remaining += entry.file.size;
		if (overallSpeed && remaining)
			queued.set(entry.id, Math.ceil(remaining / overallSpeed));
	}
	const totalSeconds =
		overallSpeed && remaining ? Math.ceil(remaining / overallSpeed) : undefined;
	return { speed, overallSpeed, fileSeconds, totalSeconds, queued };
}

// Keep five seconds of samples. Measure actual elapsed time because
// browsers throttle timers in background tabs.
class TransferRate {
	bytes = 0;
	speed?: number;
	private samples = [{ time: performance.now(), bytes: 0 }];

	sample(now: number) {
		this.samples.push({ time: now, bytes: this.bytes });
		while (this.samples.length > 2 && this.samples[1].time <= now - 5000)
			this.samples.shift();
		const first = this.samples[0];
		const elapsed = now - first.time;
		if (elapsed >= 500)
			this.speed = (1000 * (this.bytes - first.bytes)) / elapsed;
		return this.speed;
	}
}

// Serialize writes so two drops targeting the same path cannot interleave.
export class UploadQueue {
	private entries: Entry[] = [];
	private listeners = new Set<() => void>();
	private nextId = 0;
	private overall?: TransferRate;
	private timer?: ReturnType<typeof setInterval>;
	private current?: {
		id: number;
		controller: AbortController;
		rate?: TransferRate;
	};
	private send: typeof uploadFile;

	private refresh: (server: string) => void;

	constructor(refresh: (server: string) => void, send = uploadFile) {
		this.refresh = refresh;
		this.send = send;
	}
	subscribe = (notify: () => void) => {
		this.listeners.add(notify);
		return () => {
			this.listeners.delete(notify);
		};
	};
	snapshot = () => this.entries;

	private publish(entries: Entry[]) {
		this.entries = entries;
		for (const notify of this.listeners) notify();
	}

	add({ uuid, name, short_id }: Destination, dir: string, files: File[]) {
		const previous = this.entries.some(
			(item) =>
				item.status === "failed" ||
				item.status === "sending" ||
				item.status === "queued",
		)
			? this.entries
			: [];
		this.publish([
			...previous,
			...files.map((file) => ({
				id: this.nextId++,
				server: { uuid, name, short_id },
				dir,
				file,
				sent: 0,
				status: "queued" as const,
			})),
		]);
		void this.run();
	}

	cancel(id?: number) {
		this.publish(
			this.entries.map((item) =>
				(id === undefined || item.id === id) &&
				(item.status === "sending" || item.status === "queued")
					? { ...item, status: "canceled" }
					: item,
			),
		);
		if (id === undefined || this.current?.id === id)
			this.current?.controller.abort();
	}

	clear() {
		if (!totals(this.entries).pending) this.publish([]);
	}

	retry(id: number) {
		this.publish(
			this.entries.map((item) =>
				item.id === id && item.status === "failed"
					? { ...item, status: "queued", sent: 0, error: undefined }
					: item,
			),
		);
		void this.run();
	}

	private patch(id: number, patch: Partial<Entry>) {
		this.publish(
			this.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
		);
	}

	private sample() {
		if (!this.current || this.current.controller.signal.aborted) return;
		const now = performance.now();
		this.patch(this.current.id, {
			speed: this.current.rate?.sample(now),
			overallSpeed: this.overall?.sample(now),
		});
	}

	private async run() {
		if (this.current) return;
		const item = this.entries.find((e) => e.status === "queued");
		if (!item) {
			clearInterval(this.timer);
			this.overall = undefined;
			return;
		}
		const controller = new AbortController();
		this.current = { id: item.id, controller };
		const update = (patch: Partial<Entry>) => {
			if (!controller.signal.aborted) this.patch(item.id, patch);
		};
		update({
			status: "sending",
			speed: undefined,
			overallSpeed: this.overall?.speed,
		});
		const progress = (sent: number) => {
			if (controller.signal.aborted || this.current?.id !== item.id) return;
			if (!this.overall) {
				this.overall = new TransferRate();
				this.timer = setInterval(() => this.sample(), 1000);
			}
			this.current.rate ??= new TransferRate();
			const rate = this.current.rate;
			// Count new wire bytes only. Removing a canceled file from the
			// remaining work must never make the measured throughput negative.
			this.overall.bytes += sent - rate.bytes;
			rate.bytes = sent;
			update({ sent });
		};
		try {
			await this.send(
				item.server.uuid,
				item.dir,
				item.file,
				controller.signal,
				progress,
			);
			if (this.current.rate?.bytes !== item.file.size) progress(item.file.size);
			update({ status: "done", sent: item.file.size });
		} catch (error) {
			update({
				status: "failed",
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			this.current = undefined;
			void this.run();
			this.refresh(item.server.uuid);
		}
	}
}
