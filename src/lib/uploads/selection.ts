import { join } from "#/components/server/files/paths";

export type UploadInput = {
	dir: string;
	source: File | { kind: "directory"; name: string; size: 0 };
};

function segment(name: string) {
	if (
		!name ||
		name === "." ||
		name === ".." ||
		name.includes("/") ||
		name.includes("\0")
	)
		throw new Error("Invalid upload path");
	return name;
}

function readFile(entry: FileSystemEntry): Promise<File> {
	if (!entry.isFile) throw new Error("Unreadable file");
	return new Promise((resolve, reject) =>
		(entry as FileSystemFileEntry).file(resolve, reject),
	);
}

type Entry = FileSystemEntry | FileSystemDirectoryHandle | FileSystemFileHandle;
export type UploadSelection = DataTransfer | FileSystemDirectoryHandle | File[];

function isDirectory(
	entry: Entry,
): entry is FileSystemDirectoryEntry | FileSystemDirectoryHandle {
	return "kind" in entry ? entry.kind === "directory" : entry.isDirectory;
}

async function* children(
	entry: FileSystemDirectoryEntry | FileSystemDirectoryHandle,
	signal: AbortSignal,
) {
	if ("kind" in entry) {
		yield* entry.values();
		return;
	}
	const reader = entry.createReader();
	// Chromium returns a directory in batches. Only an empty batch means EOF.
	while (true) {
		signal.throwIfAborted();
		const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
			reader.readEntries(resolve, reject),
		);
		if (!batch.length) break;
		yield* batch;
	}
}

async function visit(
	entry: Entry,
	dir: string,
	result: UploadInput[],
	signal: AbortSignal,
) {
	signal.throwIfAborted();
	const name = segment(entry.name);
	if (!isDirectory(entry)) {
		const file =
			"kind" in entry ? await entry.getFile() : await readFile(entry);
		if (file.name !== name) throw new Error("Unexpected file name");
		result.push({ dir, source: file });
		return;
	}
	const childDir = join(dir, name);
	let empty = true;
	for await (const child of children(entry, signal)) {
		empty = false;
		await visit(child, childDir, result, signal);
	}
	// Wings creates parent directories for file writes and folder creation.
	if (empty) result.push({ dir, source: { kind: "directory", name, size: 0 } });
}

/** Capture every root during the drop event, before the browser protects the drag data. */
function roots(transfer: UploadSelection) {
	if (Array.isArray(transfer)) return transfer;
	if ("kind" in transfer) return [transfer];
	const items = Array.from(transfer.items).filter(
		(item) => item.kind === "file",
	);
	return items.length
		? items.map((item) => item.webkitGetAsEntry?.() ?? item.getAsFile())
		: Array.from(transfer.files);
}

export async function readSelection(
	selection: UploadSelection,
	dir: string,
	signal: AbortSignal,
) {
	const result: UploadInput[] = [];
	for (const root of roots(selection)) {
		signal.throwIfAborted();
		if (!root) throw new Error("Unreadable selection");
		if ("isDirectory" in root || "kind" in root)
			await visit(root, dir, result, signal);
		else {
			// Some browsers only supply a FileList with relative paths.
			const parts = root.webkitRelativePath?.split("/") ?? [];
			if (parts.length && parts.pop() !== root.name)
				throw new Error("Unexpected file name");
			segment(root.name);
			const destination = parts.reduce(
				(path, part) => join(path, segment(part)),
				dir,
			);
			result.push({ dir: destination, source: root });
		}
	}
	if (!result.length) throw new Error("No readable files");
	return result;
}
