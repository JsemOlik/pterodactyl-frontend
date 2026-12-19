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
		throw new Error("Invalid dropped path");
	return name;
}

function readFile(entry: FileSystemEntry): Promise<File> {
	if (!entry.isFile) throw new Error("Unreadable file");
	return new Promise((resolve, reject) =>
		(entry as FileSystemFileEntry).file(resolve, reject),
	);
}

async function visit(
	entry: FileSystemEntry,
	dir: string,
	result: UploadInput[],
	signal: AbortSignal,
) {
	signal.throwIfAborted();
	const name = segment(entry.name);
	if (!entry.isDirectory) {
		const file = await readFile(entry);
		if (file.name !== name) throw new Error("Unexpected file name");
		result.push({ dir, source: file });
		return;
	}

	const reader = (entry as FileSystemDirectoryEntry).createReader();
	const childDir = join(dir, name);
	let empty = true;
	// Chromium returns a directory in batches. Only an empty batch means EOF.
	while (true) {
		signal.throwIfAborted();
		const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
			reader.readEntries(resolve, reject),
		);
		if (!batch.length) break;
		empty = false;
		for (const child of batch) await visit(child, childDir, result, signal);
	}
	// Wings creates parent directories for file writes and folder creation.
	if (empty) result.push({ dir, source: { kind: "directory", name, size: 0 } });
}

/** Capture every root during the drop event, before the browser protects the drag data. */
export async function readDrop(
	transfer: DataTransfer,
	dir: string,
	signal: AbortSignal,
) {
	const items = Array.from(transfer.items).filter(
		(item) => item.kind === "file",
	);
	const roots = items.length
		? items.map((item) => item.webkitGetAsEntry?.() ?? item.getAsFile())
		: Array.from(transfer.files);
	const result: UploadInput[] = [];
	for (const root of roots) {
		if (!root) throw new Error("Unreadable drop");
		if ("isDirectory" in root) await visit(root, dir, result, signal);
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
