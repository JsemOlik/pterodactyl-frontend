import type { PlayerLists } from "#/api/generated/types.gen";

/** The same names the panel takes. Geyser puts a character like `.` before the names of Bedrock players. */
export function isPlayerName(name: string): boolean {
	return /^[.*+\-!]?[A-Za-z0-9_]{1,20}$/.test(name);
}

/**
 * The front of a player's head, at `size` CSS pixels (doubled for sharp screens), from mc-heads.net. `null` for names
 * that can't be a Java Edition account's, like those of Bedrock players.
 */
export function headUrl(name: string, size: number): string | null {
	return /^[A-Za-z0-9_]{1,16}$/.test(name)
		? `https://mc-heads.net/avatar/${name}/${size * 2}`
		: null;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** What a player is, for the marks next to their name and what can be done to them. */
export function standing(lists: PlayerLists, name: string) {
	return {
		operator: lists.operators.some((entry) => same(entry.name, name)),
		whitelisted: lists.whitelist.some((entry) => same(entry.name, name)),
		banned: lists.banned.some((entry) => same(entry.name, name)),
	};
}

/** By name, the way people read them. */
export function byName<T extends { name: string }>(players: T[]): T[] {
	return [...players].sort((a, b) =>
		a.name.localeCompare(b.name, undefined, { numeric: true }),
	);
}
