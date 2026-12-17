/** Paths inside a server, always absolute with forward slashes, like `/plugins/Essentials`. */

/** Cleans up a directory path: one leading slash, no trailing slash, no empty or `.` parts. */
export function normalizeDir(path: string | undefined): string {
	const parts = (path ?? "")
		.split("/")
		.filter((part) => part !== "" && part !== ".");
	return `/${parts.join("/")}`;
}

/** A child of `dir`. */
export function join(dir: string, name: string): string {
	return dir === "/" ? `/${name}` : `${dir}/${name}`;
}

/** The directory a path is in, and its name. */
export function split(path: string): { dir: string; name: string } {
	const normalized = normalizeDir(path);
	const index = normalized.lastIndexOf("/");
	return {
		dir: index <= 0 ? "/" : normalized.slice(0, index),
		name: normalized.slice(index + 1),
	};
}

/** Each step from the root to `dir`, for breadcrumbs. */
export function crumbs(dir: string): { name: string; path: string }[] {
	const parts = normalizeDir(dir).split("/").filter(Boolean);
	return parts.map((name, index) => ({
		name,
		path: `/${parts.slice(0, index + 1).join("/")}`,
	}));
}

const ARCHIVE =
	/\.(zip|tar|tgz|tar\.gz|gz|tar\.bz2|tbz2|bz2|tar\.xz|txz|xz|tar\.zst|zst|rar|7z)$/i;

export function isArchive(name: string): boolean {
	return ARCHIVE.test(name);
}

/** The editor opens files of up to 4 MiB, like the panel's limit. */
export const MAX_EDIT_SIZE = 4 * 1024 * 1024;

/** Whether a file is likely text the editor can open. Binary types are downloaded instead. */
export function isEditable(file: {
	file: boolean;
	mime: string;
	size: number;
	name: string;
}): boolean {
	if (!file.file || file.size > MAX_EDIT_SIZE || isArchive(file.name)) {
		return false;
	}
	const mime = file.mime.toLowerCase();
	return (
		mime.startsWith("text/") ||
		mime === "inode/x-empty" ||
		mime.startsWith("application/json") ||
		mime.startsWith("application/xml") ||
		mime.includes("yaml") ||
		mime.includes("toml") ||
		mime.includes("javascript") ||
		mime.includes("x-sh") ||
		mime === "application/x-empty"
	);
}

/** Whether `mode` is an octal permission like `644` or `0755`. */
export function isMode(mode: string): boolean {
	return /^[0-7]{3,4}$/.test(mode.trim());
}
