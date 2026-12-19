import { describe, expect, it, vi } from "vitest";
import { readDrop } from "./drop";
import { UploadQueue } from "./queue";

function file(name: string) {
	return {
		name,
		isFile: true,
		isDirectory: false,
		file: (accept: FileCallback) => accept(new File(["test"], name)),
	} as FileSystemFileEntry;
}

function folder(name: string, ...pages: FileSystemEntry[][]) {
	return {
		name,
		isFile: false,
		isDirectory: true,
		createReader: () => {
			let page = 0;
			return {
				readEntries: (accept: FileSystemEntriesCallback) =>
					accept(pages[page++] ?? []),
			};
		},
	} as FileSystemDirectoryEntry;
}

function transfer(...entries: FileSystemEntry[]) {
	return {
		items: entries.map((entry) => ({
			kind: "file",
			webkitGetAsEntry: () => entry,
		})),
	} as unknown as DataTransfer;
}

const server = { uuid: "server", name: "Paper", short_id: "paper" };
describe("folder drops", () => {
	it("captures mixed roots before the first await and keeps duplicate names in their folders", async () => {
		const data = transfer(
			folder("My World", [
				file("config.txt"),
				folder("deep", [file("config.txt")]),
			]),
			file("loose.txt"),
			folder("other", [folder("empty")]),
		);
		const reading = readDrop(data, "/backups", new AbortController().signal);
		for (const item of Array.from(data.items))
			item.webkitGetAsEntry = () => null;
		const result = await reading;
		expect(result.map(({ dir, source }) => [dir, source.name])).toEqual([
			["/backups/My World", "config.txt"],
			["/backups/My World/deep", "config.txt"],
			["/backups", "loose.txt"],
			["/backups/other", "empty"],
		]);
		expect(result[3].source).toMatchObject({ kind: "directory", size: 0 });
	});

	it("reads every page of a large directory", async () => {
		const first = Array.from({ length: 100 }, (_, i) => file(String(i)));
		const result = await readDrop(
			transfer(folder("logs", first, [file("last")])),
			"/",
			new AbortController().signal,
		);
		expect(result).toHaveLength(101);
		expect(result[100]).toMatchObject({
			dir: "/logs",
			source: { name: "last" },
		});
	});

	it("accepts ordinary file drops without the entries API", async () => {
		const plain = new File(["data"], "plain.txt");
		const data = { items: [], files: [plain] } as unknown as DataTransfer;
		expect(await readDrop(data, "/", new AbortController().signal)).toEqual([
			{ dir: "/", source: plain },
		]);
	});

	it("preserves relative paths on FileList fallback", async () => {
		const nested = new File(["data"], "note.txt");
		Object.defineProperty(nested, "webkitRelativePath", {
			value: "pack/docs/note.txt",
		});
		const data = { items: [], files: [nested] } as unknown as DataTransfer;
		expect(await readDrop(data, "/dest", new AbortController().signal)).toEqual(
			[{ dir: "/dest/pack/docs", source: nested }],
		);
	});
	it("rejects unsafe path components and queues nothing on a read error", async () => {
		const send = vi.fn();
		const queue = new UploadQueue({ refresh: vi.fn(), send });
		const unreadable = file("missing");
		unreadable.file = (_ok, fail) => fail?.(new DOMException("unreadable"));
		for (const bad of [folder(".."), file("a/b"), unreadable]) {
			await expect(
				queue.drop(
					server,
					"/",
					transfer(file("valid"), bad),
					new AbortController(),
				),
			).rejects.toThrow();
		}
		expect(queue.snapshot().entries).toHaveLength(0);
		expect(send).not.toHaveBeenCalled();
	});

	it("cancels a scan before any files can start", async () => {
		const send = vi.fn();
		const queue = new UploadQueue({ refresh: vi.fn(), send });
		const controller = new AbortController();
		const reading = queue.drop(
			server,
			"/",
			transfer(folder("pack", [file("one")])),
			controller,
		);
		queue.cancel();
		expect(controller.signal.aborted).toBe(true);
		await expect(reading).rejects.toThrow();
		expect(send).not.toHaveBeenCalled();
	});

	it("uses the folder API for an empty leaf and retries the original path", async () => {
		const createFolder = vi
			.fn()
			.mockRejectedValueOnce(new Error("offline"))
			.mockResolvedValue(undefined);
		const send = vi.fn();
		const queue = new UploadQueue({ refresh: vi.fn(), createFolder, send });
		await queue.drop(
			server,
			"/target",
			transfer(folder("new", [folder("empty")])),
			new AbortController(),
		);
		expect(queue.snapshot().entries[0].status).toBe("failed");
		queue.retry(0);
		await Promise.resolve();
		expect(createFolder).toHaveBeenLastCalledWith(
			"server",
			"/target/new",
			"empty",
			expect.any(AbortSignal),
		);
		expect(queue.snapshot().entries[0].status).toBe("done");
		expect(send).not.toHaveBeenCalled();
	});
});
