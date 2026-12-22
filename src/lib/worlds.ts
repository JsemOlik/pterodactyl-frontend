/** The archives a world can be imported from. */
const ARCHIVE = /(\.zip|\.tar\.gz|\.tgz)$/i;

export const WORLD_ARCHIVES = ".zip,.tar.gz,.tgz";

export const isWorldArchive = (name: string) => ARCHIVE.test(name);

/** A name for the world in `archive` that the server accepts and doesn't have yet. */
export function worldNameFor(archive: string, taken: string[]): string {
	const base =
		archive
			.replace(ARCHIVE, "")
			.normalize("NFKD")
			.replace(/[^A-Za-z0-9 ._-]+/g, "")
			.replace(/(_nether|_the_end)+$/, "")
			.slice(0, 50)
			.replace(/^[. ]+|[. ]+$/g, "") || "world";
	const used = new Set(taken.map((name) => name.toLowerCase()));
	let name = base;
	for (let count = 2; used.has(name.toLowerCase()); count++) {
		name = `${base} ${count}`;
	}
	return name;
}

/** `archive` with something unique in it, so uploading it can't replace a file on the server. */
export const uploadName = (archive: string, unique: string) =>
	archive.replace(ARCHIVE, `-${unique}$1`);
