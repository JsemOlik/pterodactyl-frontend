import { isApiError } from "#/api/client";
import { listMyServerFiles } from "#/api/generated";
import type { FileObject } from "#/api/generated/types.gen";
import { split } from "#/components/server/files/paths";

export type ConflictChoice = "overwrite" | "skip" | "keep";
export type Existing = Pick<
	FileObject,
	"name" | "size" | "modified" | "file" | "symlink" | "directory"
>;

/** Check Wings directly. A cached directory can predate an earlier upload. */
export async function listDestination(
	server: string,
	dir: string,
	signal: AbortSignal,
): Promise<Existing[]> {
	try {
		const { data } = await listMyServerFiles({
			path: { server },
			query: { directory: dir },
			cache: "no-store",
			signal,
			throwOnError: true,
		});
		return data;
	} catch (error) {
		// Some Wings versions return 500 (proxied as 502) for a missing directory.
		// Only treat it as new if a parent listing confirms the missing path.
		if (dir === "/" || !isApiError(error) || ![404, 502].includes(error.status))
			throw error;
		const { dir: parent, name } = split(dir);
		const entries = await listDestination(server, parent, signal);
		if (entries.some((entry) => entry.name === name)) throw error;
		return [];
	}
}

/** Preserve extensions, including common compound archive extensions and dotfiles. */
export function copyName(name: string, taken: Set<string>) {
	const extension = name.match(/(?:\.tar\.(?:gz|bz2|xz|zst)|\.[^.]+)$/i)?.[0];
	const suffix = extension && extension !== name ? extension : "";
	const base = name.slice(0, name.length - suffix.length);
	for (let i = 1; ; i++) {
		const candidate = `${base} (${i})${suffix}`;
		if (!taken.has(candidate)) return candidate;
	}
}
