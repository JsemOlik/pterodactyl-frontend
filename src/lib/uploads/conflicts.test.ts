import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copyName, type Existing } from "./conflicts";
import { totals, UploadQueue } from "./queue";

const server = { uuid: "one", name: "Paper", short_id: "one" };
const existing = (name: string): Existing => ({
	name,
	file: true,
	directory: false,
	symlink: false,
	size: 12,
	modified: "2026-02-02T12:00:00Z",
});
const files = (...names: string[]) =>
	names.map((name) => new File(["abc"], name));
const flush = () => vi.advanceTimersByTimeAsync(0);
function setup(names: string[]) {
	const listing = names.map(existing);
	const list = vi.fn(async () => listing);
	const send = vi.fn(
		async (
			_server: string,
			_dir: string,
			_file: File,
			_signal: AbortSignal,
			_progress: (n: number) => void,
			name?: string,
		) => {
			if (name) listing.push(existing(name));
		},
	);
	const queue = new UploadQueue({ refresh: vi.fn(), list, send });
	return { queue, send, list, listing };
}
beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});
describe("upload conflicts", () => {
	it.each([
		"overwrite",
		"keep",
		"skip",
	] as const)("applies %s only to conflicts within this selection", async (choice) => {
		const { queue, send } = setup(["a.txt", "b.txt"]);
		queue.add(server, "/", files("a.txt", "new", "b.txt"));
		queue.add(server, "/", files("b.txt"));
		await flush();
		expect(send).not.toHaveBeenCalled();
		expect(queue.snapshot().conflict?.more).toBe(true);
		queue.snapshot().conflict?.choose(choice, true);
		await flush();
		expect(send.mock.calls.map((call) => call[5])).toEqual(
			choice === "skip"
				? ["new"]
				: choice === "keep"
					? ["a (1).txt", "new", "b (1).txt"]
					: ["a.txt", "new", "b.txt"],
		);
		expect(queue.snapshot().conflict?.existing.name).toBe("b.txt");
		queue.snapshot().conflict?.choose("skip", false);
		await flush();
		expect(totals(queue.snapshot().entries)).toMatchObject({
			pending: 0,
			skipped: choice === "skip" ? 3 : 1,
			failed: 0,
		});
	});
	it("checks duplicate names again and reserves later uploads and newly occupied names", async () => {
		const { queue, send, listing } = setup([]);
		queue.add(server, "/", files("a.txt", "a.txt", "a (1).txt"));
		await flush();
		expect(queue.snapshot().conflict?.suggestion).toBe("a (2).txt");
		listing.push(existing("a (2).txt"));
		queue.snapshot().conflict?.choose("keep", false);
		await flush();
		expect(send.mock.calls.map((call) => call[5])).toEqual([
			"a.txt",
			"a (3).txt",
			"a (1).txt",
		]);
	});
	it("individual choices leave other conflicts undecided and cancellation clears the prompt", async () => {
		const { queue, send } = setup(["a", "b"]);
		queue.add(server, "/", files("a", "b"));
		await flush();
		queue.snapshot().conflict?.choose("skip", false);
		await flush();
		const next = queue.snapshot().conflict;
		expect(next?.existing.name).toBe("b");
		queue.cancel();
		next?.choose("overwrite", true);
		await flush();
		expect(queue.snapshot().conflict).toBeUndefined();
		expect(send).not.toHaveBeenCalled();
		expect(vi.getTimerCount()).toBe(0);
	});
	it("never applies overwrite to a directory or link", async () => {
		const { queue, send, listing } = setup(["a"]);
		listing.push(
			{ ...existing("link"), symlink: true },
			{ ...existing("dir"), directory: true, file: false },
		);
		queue.add(server, "/", files("a", "link", "dir"));
		await flush();
		queue.snapshot().conflict?.choose("overwrite", true);
		await flush();
		for (const name of ["link", "dir"]) {
			expect(queue.snapshot().conflict).toMatchObject({
				existing: { name },
				canOverwrite: false,
			});
			queue.snapshot().conflict?.choose("skip", false);
			await flush();
		}
		expect(send).toHaveBeenCalledTimes(1);
	});
	it("fails closed on listing errors and rechecks on retry", async () => {
		const { queue, list, send } = setup(["a"]);
		list.mockRejectedValueOnce(new Error("offline"));
		queue.add(server, "/", files("a"));
		await flush();
		expect(queue.snapshot().entries[0].status).toBe("failed");
		queue.retry(0);
		await flush();
		expect(queue.snapshot().conflict?.existing.name).toBe("a");
		expect(send).not.toHaveBeenCalled();
		queue.cancel();
		await flush();
	});
	it("asks again if the file changed during the prompt", async () => {
		const { queue, send, listing } = setup(["world.zip"]);
		queue.add(server, "/", files("world.zip"));
		await flush();
		listing[0] = { ...existing("world.zip"), size: 500 };
		queue.snapshot().conflict?.choose("overwrite", false);
		await flush();
		expect(queue.snapshot().conflict?.existing.size).toBe(500);
		expect(send).not.toHaveBeenCalled();
		queue.cancel();
		await flush();
	});
	it("lists a folder once for files sent in quick succession", async () => {
		const { queue, list, send } = setup(["taken"]);
		queue.add(server, "/", files("a", "b", "c", "taken"));
		await flush();
		expect(send).toHaveBeenCalledTimes(3);
		// Once for the folder, and again before asking about the name in use.
		expect(list).toHaveBeenCalledTimes(2);
		expect(queue.snapshot().conflict?.existing.name).toBe("taken");
		queue.cancel();
		await flush();
	});
	it("lists each folder, and lists again once the listing is old", async () => {
		const { queue, list } = setup([]);
		queue.add(server, "/", files("a"));
		await flush();
		queue.add(server, "/plugins", files("b"));
		await flush();
		expect(list).toHaveBeenCalledTimes(2);
		await vi.advanceTimersByTimeAsync(5000);
		queue.add(server, "/plugins", files("c"));
		await flush();
		expect(list).toHaveBeenCalledTimes(3);
	});
	it("leaves the time spent deciding out of the speed", async () => {
		const { queue, send } = setup(["b"]);
		let finish = () => {};
		send.mockImplementation(
			(_server, _dir, _file, _signal, progress) =>
				new Promise<void>((resolve) => {
					progress(2);
					finish = resolve;
				}),
		);
		queue.add(server, "/", files("a", "b"));
		await flush();
		await vi.advanceTimersByTimeAsync(1000);
		expect(queue.snapshot().speed).toBe(2);
		finish();
		await flush();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(queue.snapshot().conflict).toBeDefined();
		expect(queue.snapshot().speed).toBeUndefined();
		queue.snapshot().conflict?.choose("overwrite", false);
		await flush();
		await vi.advanceTimersByTimeAsync(1000);
		expect(queue.snapshot().speed).toBe(2);
		finish();
		await flush();
	});
	it("preserves compound extensions and dotfiles", () => {
		expect(copyName("map.tar.gz", new Set(["map (1).tar.gz"]))).toBe(
			"map (2).tar.gz",
		);
		expect(copyName(".env", new Set())).toBe(".env (1)");
	});
});
