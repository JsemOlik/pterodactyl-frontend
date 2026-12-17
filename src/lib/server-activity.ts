import { server } from "#/i18n/locales/en/server";

type Events = (typeof server)["activity"]["events"];

/** Sentence keys without i18next's plural suffixes. */
export type ServerEventKey = {
	[K in keyof Events]: K extends `${infer Base}_${"one" | "other"}` ? Base : K;
}[keyof Events];

/**
 * The translation key for a server event: `server:file.create-directory`
 * becomes `fileCreateDirectory`. Null for events this build has no sentence
 * for, so the feed can show the raw name instead.
 */
export function serverEventKey(event: string): ServerEventKey | null {
	if (!event.startsWith("server:")) return null;
	const key = event
		.slice("server:".length)
		.replace(/[:.-]+([a-z])/g, (_, letter: string) => letter.toUpperCase());
	const known =
		key in server.activity.events || `${key}_one` in server.activity.events;
	return known ? (key as ServerEventKey) : null;
}

/**
 * The values a sentence can use. `files` comes in a few shapes (names,
 * `{from, to}` renames, `{file, mode}` changes, or one name), so it's turned
 * into the first item plus a `count` for plurals.
 */
export function activityValues(
	properties: Record<string, unknown>,
): Record<string, string | number> {
	const values: Record<string, string | number> = {};
	for (const [key, value] of Object.entries(properties)) {
		if (typeof value === "string" || typeof value === "number") {
			values[key] = value;
		}
	}

	const files = properties.files;
	if (files !== undefined) {
		const list = Array.isArray(files) ? files : [files];
		values.count = list.length;
		values.files = list.length > 0 ? describeFile(list[0]) : "";
	}
	return values;
}

function describeFile(item: unknown): string {
	if (typeof item === "string") return item;
	if (item && typeof item === "object") {
		const record = item as Record<string, unknown>;
		if (typeof record.from === "string" && typeof record.to === "string") {
			return `${record.from} → ${record.to}`;
		}
		if (typeof record.file === "string" && typeof record.mode === "string") {
			return `${record.file} (${record.mode})`;
		}
	}
	return JSON.stringify(item);
}

/** A property's value as text for the details list. */
export function propertyText(value: unknown): string {
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return value.map(describeFile).join(", ");
	return JSON.stringify(value);
}
