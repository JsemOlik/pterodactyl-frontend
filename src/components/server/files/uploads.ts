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

// Serialize writes so two drops targeting the same path cannot interleave.
export class UploadQueue {
	private entries: Entry[] = [];
	private listeners = new Set<() => void>();
	private nextId = 0;
	private current?: { id: number; controller: AbortController };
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

	private async run() {
		if (this.current) return;
		const item = this.entries.find((e) => e.status === "queued");
		if (!item) return;
		const controller = new AbortController();
		this.current = { id: item.id, controller };
		const update = (patch: Partial<Entry>) => {
			if (!controller.signal.aborted)
				this.publish(
					this.entries.map((e) => (e.id === item.id ? { ...e, ...patch } : e)),
				);
		};
		update({ status: "sending" });
		try {
			await this.send(
				item.server.uuid,
				item.dir,
				item.file,
				controller.signal,
				(sent) => update({ sent }),
			);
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
