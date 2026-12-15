const dateTime = new Intl.DateTimeFormat(undefined, {
	dateStyle: "medium",
	timeStyle: "short",
});
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function formatDateTime(value: string | Date): string {
	return dateTime.format(new Date(value));
}

export function formatDate(value: string | Date): string {
	return date.format(new Date(value));
}

const units: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 24 * 60 * 60],
	["month", 30 * 24 * 60 * 60],
	["week", 7 * 24 * 60 * 60],
	["day", 24 * 60 * 60],
	["hour", 60 * 60],
	["minute", 60],
];

/** "3 minutes ago", "in 2 days", or "just now" for anything under a minute. */
export function formatRelative(
	value: string | Date,
	now: Date = new Date(),
	locale?: string,
): string {
	const seconds = Math.round(
		(new Date(value).getTime() - now.getTime()) / 1000,
	);
	const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
	for (const [unit, size] of units) {
		if (Math.abs(seconds) >= size) {
			return format.format(Math.trunc(seconds / size), unit);
		}
	}
	return format.format(0, "second");
}
