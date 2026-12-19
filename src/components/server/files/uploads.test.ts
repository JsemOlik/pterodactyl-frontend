import { describe, expect, it, vi } from "vitest";
import { totals, UploadQueue, type uploadFile } from "./uploads";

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
