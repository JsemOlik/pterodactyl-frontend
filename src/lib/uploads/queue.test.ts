import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { estimate, TICK_MS, totals, UploadQueue } from "./queue";
import type { uploadFile } from "./send";

const paper = { uuid: "first", name: "Paper", short_id: "first" };
const proxy = { uuid: "second", name: "Proxy", short_id: "second" };

function setup() {
	const refresh = vi.fn();
	const settled = vi.fn();
	const requests: {
		server: string;
		dir: string;
		file: File;
		signal: AbortSignal;
		progress: (bytes: number) => void;
		resolve: () => void;
		reject: (reason: Error) => void;
	}[] = [];
	const send: typeof uploadFile = (server, dir, file, signal, progress) =>
		new Promise<void>((resolve, reject) => {
			requests.push({ server, dir, file, signal, progress, resolve, reject });
			signal.addEventListener("abort", () => reject(signal.reason));
		});
	const queue = new UploadQueue({
		refresh,
		list: async () => [],
		settled,
		send,
		now: () => Date.now(),
	});
	const renders = vi.fn();
	queue.subscribe(renders);
	return { queue, refresh, settled, requests, renders };
}

const bytes = (size: number, name = String(size)) =>
	new File([new Uint8Array(size)], name);
const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe("UploadQueue", () => {
	it("sends files one at a time, to their own server and folder", async () => {
		const { queue, requests } = setup();
		queue.add(paper, "/", [bytes(4, "world.zip")]);
		await flush();
		queue.add(proxy, "/plugins", [bytes(2, "world.zip")]);
		await flush();
		expect(requests).toHaveLength(1);
		requests[0].resolve();
		await flush();
		expect(requests[1]).toMatchObject({ server: "second", dir: "/plugins" });
		requests[1].resolve();
		await flush();
		expect(totals(queue.snapshot().entries)).toMatchObject({
			sent: 6,
			size: 6,
			pending: 0,
			done: 2,
		});
	});

	it("publishes progress at most once a tick", async () => {
		const { queue, requests, renders } = setup();
		queue.add(paper, "/", [bytes(100)]);
		await flush();
		renders.mockClear();
		for (let sent = 1; sent <= 50; sent++) requests[0].progress(sent);
		expect(renders).not.toHaveBeenCalled();
		expect(queue.snapshot().entries[0].sent).toBe(0);
		vi.advanceTimersByTime(TICK_MS);
		expect(renders).toHaveBeenCalledTimes(1);
		expect(queue.snapshot().entries[0].sent).toBe(50);
		// Nothing moved, so nothing is redrawn.
		vi.advanceTimersByTime(TICK_MS * 2);
		expect(renders).toHaveBeenCalledTimes(1);
		queue.cancel();
		await flush();
	});

	it("reloads a server's files once, after its last upload", async () => {
		const { queue, refresh, requests } = setup();
		queue.add(paper, "/", [bytes(1, "a"), bytes(1, "b")]);
		await flush();
		queue.add(proxy, "/", [bytes(1, "c")]);
		await flush();
		requests[0].resolve();
		await flush();
		expect(refresh).not.toHaveBeenCalled();
		requests[1].resolve();
		await flush();
		expect(refresh.mock.calls).toEqual([["first"]]);
		requests[2].reject(new Error("full disk"));
		await flush();
		expect(refresh.mock.calls).toEqual([["first"], ["second"]]);
	});

	it("reports how the batch went once everything has finished", async () => {
		const { queue, settled, requests } = setup();
		queue.add(paper, "/", [bytes(1, "a"), bytes(1, "b")]);
		await flush();
		requests[0].resolve();
		await flush();
		expect(settled).not.toHaveBeenCalled();
		requests[1].reject(new Error("full disk"));
		await flush();
		expect(settled).toHaveBeenCalledExactlyOnceWith({ done: 1, failed: 1 });
		expect(vi.getTimerCount()).toBe(0);
	});

	it("cancels one upload or all of them, ignoring late progress", async () => {
		const { queue, requests } = setup();
		queue.add(
			paper,
			"/",
			["a", "b", "c", "d"].map((name) => bytes(3, name)),
		);
		await flush();
		queue.cancel(1);
		expect(requests[0].signal.aborted).toBe(false);
		queue.cancel(0);
		requests[0].progress(2);
		await flush();
		vi.advanceTimersByTime(TICK_MS);
		expect(requests[1].file.name).toBe("c");
		expect(queue.snapshot().entries[0]).toMatchObject({
			status: "canceled",
			sent: 0,
		});
		queue.cancel();
		await flush();
		expect(requests[1].signal.aborted).toBe(true);
		expect(requests).toHaveLength(2);
		expect(
			queue.snapshot().entries.every((item) => item.status === "canceled"),
		).toBe(true);
	});

	it("retries only the failed file, from zero", async () => {
		const { queue, requests } = setup();
		queue.add(paper, "/", [bytes(3, "a"), bytes(0, "empty")]);
		await flush();
		requests[0].progress(2);
		requests[0].reject(new Error("failure"));
		await flush();
		requests[1].resolve();
		await flush();
		expect(totals(queue.snapshot().entries)).toMatchObject({
			done: 1,
			failed: 1,
		});
		expect(queue.snapshot().entries[0].error).toBe("failure");
		queue.retry(0);
		await flush();
		expect(requests[2].file.name).toBe("a");
		expect(queue.snapshot().entries[0]).toMatchObject({ sent: 0 });
		requests[2].resolve();
		await flush();
		expect(totals(queue.snapshot().entries)).toMatchObject({
			done: 2,
			failed: 0,
		});
		queue.clear();
		expect(queue.snapshot().entries).toEqual([]);
	});

	it("starts a new batch without the finished uploads, keeping failures", async () => {
		const { queue, requests } = setup();
		queue.add(paper, "/", [bytes(1, "a"), bytes(1, "b")]);
		await flush();
		requests[0].resolve();
		await flush();
		requests[1].reject(new Error("failure"));
		await flush();
		queue.add(paper, "/", [bytes(1, "c")]);
		await flush();
		expect(queue.snapshot().entries.map((item) => item.source.name)).toEqual([
			"b",
			"c",
		]);
		requests[2].resolve();
		await flush();
	});
});

describe("upload speed and time left", () => {
	it("measures the whole batch, across files", async () => {
		const { queue, requests } = setup();
		queue.add(paper, "/", [bytes(20), bytes(30), bytes(100)]);
		await flush();
		const read = () => {
			const { entries, speed } = queue.snapshot();
			return { speed, ...estimate(entries, speed) };
		};
		expect(read().speed).toBeUndefined();
		requests[0].progress(10);
		vi.advanceTimersByTime(1000);
		expect(read()).toMatchObject({ speed: 10, remaining: 140, seconds: 14 });
		requests[0].resolve();
		await flush();
		requests[1].progress(30);
		vi.advanceTimersByTime(1000);
		// 50 bytes in 2 seconds, counting the 10 bytes the first file finished with.
		expect(read().speed).toBe(25);
		queue.cancel(2);
		expect(read().remaining).toBe(0);
		expect(read().seconds).toBeUndefined();
		requests[1].resolve();
		await flush();
		expect(read().speed).toBeUndefined();
	});

	it("drops to zero when stalled", async () => {
		const { queue, requests } = setup();
		queue.add(paper, "/", [bytes(100)]);
		await flush();
		requests[0].progress(20);
		vi.advanceTimersByTime(2000);
		expect(queue.snapshot().speed).toBe(10);
		vi.advanceTimersByTime(6000);
		expect(queue.snapshot().speed).toBe(0);
		queue.cancel();
		await flush();
		expect(vi.getTimerCount()).toBe(0);
	});
});
