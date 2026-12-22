import type { AddonUpdate, ServerUpdates } from "#/api/generated/types.gen";
import { can } from "#/components/server/status";

type Entry = Pick<ServerUpdates, "server" | "unavailable">;

/** Updating replaces a file, which takes all three. */
export const canUpdateAddons = ({ server, unavailable }: Entry) =>
	!unavailable &&
	can(server, "file.create") &&
	can(server, "file.update") &&
	can(server, "file.delete");

export const canUpdateModpack = (entry: Entry) =>
	canUpdateAddons(entry) && can(entry.server, "settings.reinstall");

/**
 * What "Update all" takes: not the ones that need something new first, which
 * would keep the server from loading them.
 */
export const updatable = (
	entry: Pick<ServerUpdates, "server" | "unavailable" | "addons">,
): AddonUpdate[] =>
	canUpdateAddons(entry)
		? entry.addons.filter((addon) => addon.needs.length === 0)
		: [];

export const countUpdates = (
	entries: Pick<ServerUpdates, "addons" | "modpack">[],
) =>
	entries.reduce(
		(count, { addons, modpack }) => count + addons.length + (modpack ? 1 : 0),
		0,
	);

/** Runs `work` for each item, at most `limit` at a time. */
export async function eachLimited<T>(
	items: readonly T[],
	limit: number,
	work: (item: T) => Promise<void>,
): Promise<void> {
	const waiting = [...items];
	await Promise.all(
		Array.from({ length: Math.min(limit, items.length) }, async () => {
			for (let item = waiting.shift(); item; item = waiting.shift()) {
				await work(item);
			}
		}),
	);
}
