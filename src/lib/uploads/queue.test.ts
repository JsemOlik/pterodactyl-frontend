import { afterEach, describe, expect, it, vi } from "vitest";
import { estimates, totals, UploadQueue, type uploadFile } from "./uploads";

const server = { uuid: "first", name: "Paper", short_id: "first" };
function setup() {
	const refresh = vi.fn();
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
	const queue = new UploadQueue(refresh, send);
	return { queue, refresh, requests };
}

describe("UploadQueue", () => {
	it("weighs progress by file size and remembers each destination", async () => {
		const { queue, refresh, requests } = setup();
		const file = new File(["data"], "world.zip");
		queue.add(server, "/", [file]);
		queue.add(
			{ uuid: "second", name: "Second", short_id: "second" },
			"/backups",
			[new File(["ab"], file.name)],
		);
		requests[0].progress(3);
		expect(totals(queue.snapshot())).toMatchObject({
			sent: 3,
			size: 6,
			pending: 2,
		});
		requests[0].resolve();
		await Promise.resolve();
		expect(requests[1].dir).toBe("/backups");
		expect(totals(queue.snapshot())).toMatchObject({
			sent: 4,
			size: 6,
			pending: 1,
			done: 1,
		});
		requests[1].resolve();
		await Promise.resolve();
		expect(requests.map((r) => r.server)).toEqual(["first", "second"]);
		expect(refresh.mock.calls).toEqual([["first"], ["second"]]);
		expect(totals(queue.snapshot())).toMatchObject({
			sent: 6,
			size: 6,
			pending: 0,
			done: 2,
		});
	});
	it("skips canceled files and ignores late progress after abort", async () => {
		const { queue, requests } = setup();
		queue.add(
			server,
			"/",
			["a", "b", "c", "d"].map((name) => new File(["abc"], name)),
		);
		queue.cancel(1);
		expect(requests[0].signal.aborted).toBe(false);
		queue.cancel(0);
		requests[0].progress(2);
		await Promise.resolve();
		expect(requests[1].file.name).toBe("c");
		expect(totals(queue.snapshot())).toMatchObject({
			sent: 0,
			size: 6,
			pending: 2,
		});
		queue.cancel();
		await Promise.resolve();
		expect(requests[1].signal.aborted).toBe(true);
		expect(requests).toHaveLength(2);
		expect(queue.snapshot().every((e) => e.status === "canceled")).toBe(true);
	});
	it("continues after errors and retries only the failed file from zero", async () => {
		const { queue, requests } = setup();
		queue.add(server, "/", [new File(["123"], "a"), new File([], "empty")]);
		requests[0].progress(2);
		requests[0].reject(new Error("failure"));
		await Promise.resolve();
		requests[1].resolve();
		await Promise.resolve();
		expect(totals(queue.snapshot())).toMatchObject({ done: 1, failed: 1 });
		queue.retry(0);
		expect(requests[2].file.name).toBe("a");
		expect(queue.snapshot()[0].sent).toBe(0);
		requests[2].resolve();
		await Promise.resolve();
		expect(totals(queue.snapshot())).toMatchObject({ done: 2, failed: 0 });
		queue.clear();
		expect(queue.snapshot()).toEqual([]);
	});
});

describe("upload estimates", () => {
	afterEach(() => {
		vi.useRealTimers();
	});
	it("includes the wait for earlier files and removes canceled bytes", async () => {
		vi.useFakeTimers();
		const { queue, requests } = setup();
		queue.add(
			server,
			"/",
			[110, 42, 18].map(
				(size) => new File([new Uint8Array(size)], String(size)),
			),
		);
		const read = () => estimates(queue.snapshot());
		requests[0].progress(0);
		expect(read().speed).toBeUndefined();
		requests[0].progress(10);
		vi.advanceTimersByTime(1000);
		expect(read()).toMatchObject({
			speed: 10,
			fileSeconds: 10,
			totalSeconds: 16,
		});
		expect(read().queued.get(1)).toBe(15);
		expect(read().queued.get(2)).toBe(16);
		queue.cancel(1);
		expect(read().totalSeconds).toBe(12);
		expect(read().queued.has(1)).toBe(false);
		requests[0].progress(110);
		expect(read().fileSeconds).toBeUndefined();
		requests[0].resolve();
		await Promise.resolve();
		expect(read().speed).toBeUndefined();
		expect(read().overallSpeed).toBe(10);
		queue.cancel();
		await Promise.resolve();
		expect(vi.getTimerCount()).toBe(0);
	});
	it("measures batches of short files across transfer boundaries", async () => {
		vi.useFakeTimers();
		const { queue, requests } = setup();
		queue.add(
			server,
			"/",
			[20, 30, 100].map(
				(size) => new File([new Uint8Array(size)], String(size)),
			),
		);
		for (const index of [0, 1]) {
			requests[index].progress(0);
			vi.advanceTimersByTime(400);
			requests[index].resolve();
			await Promise.resolve();
		}
		requests[2].progress(0);
		vi.advanceTimersByTime(200);
		const result = estimates(queue.snapshot());
		expect(result.overallSpeed).toBe(50);
		expect(result.totalSeconds).toBe(2);
		expect(result.speed).toBeUndefined();
		queue.cancel();
		await Promise.resolve();
	});
	it("stops estimating when stalled and resets speed on retry", async () => {
		vi.useFakeTimers();
		const { queue, requests } = setup();
		queue.add(server, "/", [new File([new Uint8Array(100)], "file")]);
		const read = () => estimates(queue.snapshot());
		requests[0].progress(20);
		vi.advanceTimersByTime(2000);
		expect(read().speed).toBe(10);
		vi.advanceTimersByTime(4000);
		expect(read().speed).toBe(0);
		expect(read().totalSeconds).toBeUndefined();
		requests[0].progress(45);
		vi.advanceTimersByTime(1000);
		expect(read()).toMatchObject({ speed: 5, fileSeconds: 11 });
		requests[0].reject(new Error("failure"));
		await Promise.resolve();
		queue.retry(0);
		expect(read().speed).toBeUndefined();
		requests[1].progress(0);
		queue.cancel();
		await Promise.resolve();
		expect(vi.getTimerCount()).toBe(0);
	});
});
